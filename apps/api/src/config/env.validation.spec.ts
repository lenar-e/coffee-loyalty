import 'reflect-metadata';
import { validateEnv } from './env.validation';

const DATABASE_URL = 'postgresql://user:s3cret@localhost:5432/db';

function errorMessage(raw: Record<string, unknown>): string {
  try {
    validateEnv(raw);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

describe('validateEnv', () => {
  it('applies defaults and converts the port', () => {
    expect(validateEnv({ DATABASE_URL })).toMatchObject({ NODE_ENV: 'development', PORT: 3000 });
    expect(validateEnv({ DATABASE_URL, PORT: '8080' }).PORT).toBe(8080);
  });

  it('accepts a single-label host, as in docker compose', () => {
    expect(errorMessage({ DATABASE_URL: 'postgresql://u:p@postgres:5432/db' })).toBe('');
  });

  it.each([{}, { DATABASE_URL: 'not-a-url' }, { DATABASE_URL, PORT: 'abc' }])(
    'rejects %j',
    (raw) => {
      expect(errorMessage(raw)).toContain('Invalid environment');
    },
  );

  it('does not leak values into the error', () => {
    const message = errorMessage({ DATABASE_URL: 'mysql://user:s3cret@localhost/db' });
    expect(message).toContain('Invalid environment');
    expect(message).not.toContain('s3cret');
  });
});
