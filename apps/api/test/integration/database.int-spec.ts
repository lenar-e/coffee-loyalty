import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { cleanDatabase, testDatabaseUrl } from './test-database';

describe('database', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
    prisma = app.get(PrismaService);
  });
  afterAll(() => app.close());

  it('makes the API ready', () => request(app.getHttpServer()).get('/health/ready').expect(200));

  it('is cleaned between tests', async () => {
    await prisma.$executeRaw`CREATE TABLE "Clean Probe" (id serial PRIMARY KEY)`;
    try {
      await prisma.$executeRaw`INSERT INTO "Clean Probe" DEFAULT VALUES`;
      await cleanDatabase(prisma);
      expect(await prisma.$queryRaw`SELECT * FROM "Clean Probe"`).toEqual([]);
    } finally {
      await prisma.$executeRaw`DROP TABLE "Clean Probe"`;
    }
  });

  it('is never the development one', () => {
    const saved = process.env.TEST_DATABASE_URL;
    process.env.TEST_DATABASE_URL = 'postgresql://u:p@localhost:5432/loyalty';
    try {
      expect(testDatabaseUrl).toThrow('_test');
    } finally {
      if (saved === undefined) delete process.env.TEST_DATABASE_URL;
      else process.env.TEST_DATABASE_URL = saved;
    }
  });
});
