import type { Server } from 'node:http';
import { Writable } from 'node:stream';
import { Body, Controller, Get, type INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import { IsString, Matches, ValidateNested } from 'class-validator';
import { PARAMS_PROVIDER_TOKEN } from 'nestjs-pino';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { TelegramUserId } from '../src/common/auth/telegram-user.decorator';
import { ApiException } from '../src/common/errors/api.exception';
import { httpLogOptions } from '../src/common/logging/logger.options';
import { createOpenApiDocument } from '../src/openapi';
import { PrismaService } from '../src/prisma/prisma.service';

const PHONE = '+79161234567';
const REQUEST_ID = '3f2b8c1e-1234-4321-8765-123456789012';

class ContactDto {
  @Matches(/^\+\d+$/)
  phone!: string;
}

class ProbeDto {
  @IsString()
  name!: string;

  @ValidateNested()
  @Type(() => ContactDto)
  contact!: ContactDto;
}

/** Stands in for business routes: has no access settings of its own. */
@Controller('probe')
class ProbeController {
  @Get('user')
  user(@TelegramUserId() id: bigint) {
    return { id: String(id) };
  }

  @Post('body')
  body(@Body() dto: ProbeDto) {
    return dto;
  }

  @Get('forbidden')
  forbidden() {
    throw new ApiException('FORBIDDEN');
  }

  @Get('crash')
  crash() {
    throw Object.assign(new Error(`No customer with phone ${PHONE}`), {
      config: { password: 'attached-secret' },
    });
  }
}

describe('rules common to all routes', () => {
  const token = process.env.SERVICE_TOKEN!;
  let logs = '';
  let app: INestApplication<Server>;

  const get = (path: string) => request(app.getHttpServer()).get(path);
  const post = (path: string) =>
    request(app.getHttpServer()).post(path).auth(token, { type: 'bearer' });

  beforeAll(async () => {
    const stream = new Writable({
      write(chunk: Buffer, _encoding, done) {
        logs += chunk.toString();
        done();
      },
    });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProbeController],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(PARAMS_PROVIDER_TOKEN)
      .useValue({ pinoHttp: [httpLogOptions('trace'), stream] })
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });
  beforeEach(() => (logs = ''));
  afterAll(() => app.close());

  describe('service token', () => {
    it.each([
      ['no header', undefined],
      ['wrong token', `Bearer ${'y'.repeat(32)}`],
      ['empty token', 'Bearer '],
      ['another scheme', `Basic ${process.env.SERVICE_TOKEN}`],
      ['token without a scheme', process.env.SERVICE_TOKEN],
      ['token with extra text', `Bearer ${process.env.SERVICE_TOKEN} x`],
    ])('rejects %s', async (_name, header) => {
      const call = get('/probe/user').set('X-Telegram-User-Id', '42');
      if (header) void call.set('Authorization', header);
      const { body } = await call.expect(401);
      expect(body).toMatchObject({ code: 'UNAUTHORIZED' });
    });

    it('accepts the right token', () =>
      get('/probe/user')
        .auth(token, { type: 'bearer' })
        .set('X-Telegram-User-Id', '42')
        .expect(200, { id: '42' }));

    it('is not needed for health checks', () => get('/health/live').expect(200));
  });

  describe('Telegram user', () => {
    it('keeps IDs longer than 32 bits', () =>
      get('/probe/user')
        .auth(token, { type: 'bearer' })
        .set('X-Telegram-User-Id', '4503599627370495')
        .expect(200, { id: '4503599627370495' }));

    it.each([undefined, '0', '-1', '1.5', 'abc', '4503599627370496', '1'.repeat(40)])(
      'rejects %s',
      async (id) => {
        const call = get('/probe/user').auth(token, { type: 'bearer' });
        if (id) void call.set('X-Telegram-User-Id', id);
        const { body } = await call.expect(400);
        expect(body).toMatchObject({ code: 'INVALID_TELEGRAM_USER' });
      },
    );
  });

  describe('errors', () => {
    it('lists broken rules without repeating the values', async () => {
      const { body, text } = await post('/probe/body')
        .send({ name: 1, contact: { phone: '8916-secret' }, extra: true })
        .expect(400);
      expect(body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: expect.arrayContaining([
          'name: isString',
          'contact.phone: matches',
          'extra: whitelistValidation',
        ]) as unknown,
      });
      expect(text).not.toContain('8916-secret');
    });

    it('does not repeat a malformed body', async () => {
      const { body, text } = await post('/probe/body')
        .type('json')
        .send('{"phone": secret')
        .expect(400);
      expect(body).toMatchObject({ code: 'REQUEST_REJECTED' });
      expect(text).not.toContain('secret');
    });

    it('does not repeat the address of an unknown route', async () => {
      const { body, text } = await get('/nothing-here').expect(404);
      expect(body).toMatchObject({ code: 'NOT_FOUND' });
      expect(text).not.toContain('nothing-here');
    });

    it('returns the code of a known error', async () => {
      const { body } = await get('/probe/forbidden').auth(token, { type: 'bearer' }).expect(403);
      expect(body).toMatchObject({ code: 'FORBIDDEN' });
    });

    it('hides the reason of an unexpected error', async () => {
      const response = await get('/probe/crash').auth(token, { type: 'bearer' }).expect(500);
      expect(response.body).toEqual({
        code: 'INTERNAL_ERROR',
        message: 'Internal error',
        requestId: response.headers['x-request-id'],
      });
    });
  });

  describe('logs', () => {
    it('carry the request ID of the bot', async () => {
      const response = await get('/probe/forbidden')
        .auth(token, { type: 'bearer' })
        .set('X-Request-Id', REQUEST_ID)
        .expect(403);
      expect(response.headers['x-request-id']).toBe(REQUEST_ID);
      expect(response.body).toMatchObject({ requestId: REQUEST_ID });
      expect(logs).toContain(REQUEST_ID);
    });

    it('replace a request ID that is not a UUID', async () => {
      const response = await get('/health/live').set('X-Request-Id', PHONE);
      expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    });

    it('describe an unexpected error without personal data and secrets', async () => {
      await get(`/probe/crash?phone=${encodeURIComponent(PHONE)}`)
        .auth(token, { type: 'bearer' })
        .expect(500);
      expect(logs).toContain('No customer with phone [phone]');
      expect(logs).toContain('/probe/crash');
      expect(logs).not.toContain('9161234567');
      expect(logs).not.toContain(token);
      expect(logs).not.toContain('attached-secret');
    });

    it('leave out the request body', async () => {
      await post('/probe/body')
        .send({ name: 'Anna', contact: { phone: PHONE } })
        .expect(201);
      expect(logs).toContain('/probe/body');
      expect(logs).not.toContain('Anna');
      expect(logs).not.toContain('9161234567');
    });
  });

  describe('OpenAPI', () => {
    it('describes access, the user header and errors', () => {
      const { paths } = createOpenApiDocument(app);
      const route = paths['/probe/user']?.get;
      expect(route?.parameters).toEqual([
        expect.objectContaining({ name: 'X-Telegram-User-Id', in: 'header', required: true }),
      ]);
      expect(Object.keys(route?.responses ?? {})).toEqual(
        expect.arrayContaining(['400', '401', '500']),
      );
      expect(paths['/health/live']?.get?.security).toEqual([{}]);
    });

    it('matches reality: only the listed routes work without a token', async () => {
      const { paths } = createOpenApiDocument(app);
      const open: string[] = [];
      for (const [path, item] of Object.entries(paths)) {
        for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
          if (!item[method]) continue;
          const response = await request(app.getHttpServer())[method](path.replace(/{.*?}/g, '1'));
          if (response.status !== 401) open.push(`${method} ${path}`);
        }
      }
      expect(open.sort()).toEqual(['get /health/live', 'get /health/ready']);
    });
  });
});
