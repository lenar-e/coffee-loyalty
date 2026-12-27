import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { parseEnv } from 'node:util';
import { setupEnv } from './setup-env.mjs';

let root;
let output;
const log = (line) => output.push(line);
const path = (app) => join(root, 'apps', app, '.env');
const read = (app) => parseEnv(readFileSync(path(app), 'utf8'));

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'setup-env-'));
  output = [];
  for (const app of ['api', 'bot']) {
    const example = join('apps', app, '.env.example');
    cpSync(join(import.meta.dirname, '..', example), join(root, example));
  }
});
afterEach(() => rmSync(root, { recursive: true }));

test('creates both files with shared token and separate keys', () => {
  setupEnv(root, log);
  const api = read('api');
  assert.equal(api.SERVICE_TOKEN.length, 64);
  assert.equal(api.SERVICE_TOKEN, read('bot').SERVICE_TOKEN);
  assert.equal(Buffer.from(api.PHONE_ENCRYPTION_KEY, 'base64').length, 32);
  assert.notEqual(api.PHONE_ENCRYPTION_KEY, api.PHONE_HASH_KEY);
  assert.equal(statSync(path('api')).mode & 0o777, 0o600);
});

test('does not print secrets', () => {
  setupEnv(root, log);
  assert.ok(!output.join('\n').includes(read('api').SERVICE_TOKEN));
});

test('never changes existing files', () => {
  setupEnv(root, log);
  const before = ['api', 'bot'].map((app) => readFileSync(path(app), 'utf8'));
  setupEnv(root, log);
  assert.deepEqual(
    ['api', 'bot'].map((app) => readFileSync(path(app), 'utf8')),
    before,
  );
});

test('reuses the token of an existing file and lists its missing variables', () => {
  const token = 'existing';
  writeFileSync(path('bot'), ['BOT_TOKEN=1:a', `SERVICE_TOKEN=${token}`].join('\n'));
  setupEnv(root, log);
  assert.equal(read('api').SERVICE_TOKEN, token);
  assert.match(output.join('\n'), /add from \.env\.example: API_URL, LOG_LEVEL/);
});
