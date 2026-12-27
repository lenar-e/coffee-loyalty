import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('health endpoints', () => {
  const prisma = { $queryRaw: jest.fn() };
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(() => app.close());

  it('is ready when the database responds', async () => {
    prisma.$queryRaw.mockResolvedValue([]);
    await request(app.getHttpServer()).get('/health/ready').expect(200);
  });

  it('is alive but not ready when the database is down', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'));
    const { body, text } = await request(app.getHttpServer()).get('/health/ready').expect(503);
    expect(body).toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    expect(text).not.toContain('connection refused');
    await request(app.getHttpServer()).get('/health/live').expect(200);
  });
});
