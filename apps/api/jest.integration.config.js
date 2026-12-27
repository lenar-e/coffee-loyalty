/** Tests that need a real PostgreSQL: `docker compose up -d`, then `pnpm test:integration`. */
/** @type {import('jest').Config} */
module.exports = {
  ...require('./jest.config.js'),
  roots: ['<rootDir>/test/integration'],
  testRegex: '\\.int-spec\\.ts$',
  setupFiles: ['<rootDir>/test/setup-env.ts', '<rootDir>/test/integration/use-test-database.ts'],
  globalSetup: '<rootDir>/test/integration/global-setup.ts',
  // All files share one database.
  maxWorkers: 1,
};
