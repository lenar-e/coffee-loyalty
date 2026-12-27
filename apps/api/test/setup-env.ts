// Fixed values: tests must not depend on the developer's .env.
Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'fatal',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
  SERVICE_TOKEN: 'test-service-token'.padEnd(32, '-'),
  PHONE_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
  PHONE_HASH_KEY: Buffer.alloc(32, 2).toString('base64'),
  QUICK_RESTO_MODE: 'fake',
  MESSAGING_ENABLED: 'false',
});
