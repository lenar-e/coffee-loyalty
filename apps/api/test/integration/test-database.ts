import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

/** Separate from the development database, because tests delete all rows. */
export function testDatabaseUrl(): string {
  const url =
    process.env.TEST_DATABASE_URL ?? 'postgresql://loyalty:loyalty@localhost:5432/loyalty_test';
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must name a database that ends with "_test"');
  }
  return url;
}

export function createClient(url: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

/** Deletes all rows of all tables. Call it before each test. */
export async function cleanDatabase(prisma: PrismaClient): Promise<void> {
  const [db] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
  if (!db?.name.endsWith('_test'))
    throw new Error('Refusing to clean a database that is not a test one');

  const tables = await prisma.$queryRaw<{ name: string }[]>`
    SELECT format('%I.%I', schemaname, tablename) AS name FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length > 0) {
    await prisma.$executeRawUnsafe(
      `TRUNCATE ${tables.map(({ name }) => name).join(', ')} RESTART IDENTITY CASCADE`,
    );
  }
}
