import 'reflect-metadata';
import { validateEnv } from './env.validation';

const valid = {
  DATABASE_URL: 'postgresql://user:s3cret@localhost:5432/db',
  SERVICE_TOKEN: 'x'.repeat(32),
  PHONE_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
  PHONE_HASH_KEY: Buffer.alloc(32, 2).toString('base64'),
  QUICK_RESTO_MODE: 'fake',
};
const live = {
  QUICK_RESTO_MODE: 'live',
  QUICK_RESTO_URL: 'https://demo.quickresto.ru/platform/online',
  QUICK_RESTO_LOGIN: 'login',
  QUICK_RESTO_PASSWORD: 'password',
};

function errorMessage(raw: Record<string, unknown>): string {
  try {
    validateEnv(raw);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

describe('validateEnv', () => {
  it('applies defaults and converts types', () => {
    expect(validateEnv(valid)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      MESSAGING_ENABLED: false,
      BUSINESS_TIMEZONE: 'Europe/Moscow',
    });
    expect(validateEnv({ ...valid, PORT: '8080' }).PORT).toBe(8080);
  });

  it('accepts a single-label host, as in docker compose', () => {
    expect(errorMessage({ ...valid, DATABASE_URL: 'postgresql://u:p@postgres:5432/db' })).toBe('');
  });

  it.each(Object.keys(valid))('requires %s and treats an empty value as missing', (name) => {
    expect(errorMessage({ ...valid, [name]: '' })).toContain(name);
    expect(errorMessage({ ...valid, [name]: undefined })).toContain(name);
  });

  it.each([
    ['DATABASE_URL', 'not-a-url'],
    ['PORT', 'abc'],
    ['LOG_LEVEL', 'loud'],
    ['SERVICE_TOKEN', 'short'],
    ['PHONE_ENCRYPTION_KEY', 'not-a-key'],
    ['QUICK_RESTO_MODE', 'demo'],
    ['MESSAGING_ENABLED', 'yes'],
    ['ADMIN_TELEGRAM_IDS', '1;2'],
    ['BUSINESS_TIMEZONE', 'Moscow'],
  ])('rejects %s=%s', (name, value) => {
    expect(errorMessage({ ...valid, [name]: value })).toContain(name);
  });

  it('parses MESSAGING_ENABLED and requires a bot token when it is on', () => {
    expect(validateEnv({ ...valid, MESSAGING_ENABLED: 'false' }).MESSAGING_ENABLED).toBe(false);
    expect(errorMessage({ ...valid, MESSAGING_ENABLED: 'true' })).toContain('BOT_TOKEN');
    expect(
      validateEnv({ ...valid, MESSAGING_ENABLED: 'true', BOT_TOKEN: '1:a' }).MESSAGING_ENABLED,
    ).toBe(true);
  });

  it('requires Quick Resto credentials in live mode only', () => {
    expect(errorMessage({ ...valid, ...live })).toBe('');
    for (const name of ['QUICK_RESTO_URL', 'QUICK_RESTO_LOGIN', 'QUICK_RESTO_PASSWORD']) {
      expect(errorMessage({ ...valid, ...live, [name]: '' })).toContain(name);
    }
  });

  it('forbids the fake Quick Resto in production', () => {
    expect(errorMessage({ ...valid, NODE_ENV: 'production' })).toContain('QUICK_RESTO_MODE');
    expect(errorMessage({ ...valid, ...live, NODE_ENV: 'production' })).toBe('');
  });

  it('does not leak values into the error', () => {
    const message = errorMessage({ DATABASE_URL: 'mysql://user:s3cret@localhost/db' });
    expect(message).toContain('DATABASE_URL');
    expect(message).not.toContain('s3cret');
  });
});
