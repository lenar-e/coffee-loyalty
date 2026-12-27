// Creates apps/api/.env and apps/bot/.env from the examples and fills in random secrets.
// Existing files are never changed. Also turns on the git hooks of this repository.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const APPS = ['api', 'bot'];

export function setupEnv(root, log = console.log) {
  const files = APPS.map((app) => ({
    name: `apps/${app}/.env`,
    path: join(root, 'apps', app, '.env'),
    example: readFileSync(join(root, 'apps', app, '.env.example'), 'utf8'),
  }));
  const existing = files
    .filter((file) => existsSync(file.path))
    .map((file) => ({ ...file, values: parseEnv(readFileSync(file.path, 'utf8')) }));

  // The API and the bot must share one token, so reuse it if one of the files already exists.
  const secrets = {
    SERVICE_TOKEN:
      existing.map((file) => file.values.SERVICE_TOKEN).find(Boolean) ??
      randomBytes(32).toString('hex'),
    PHONE_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    PHONE_HASH_KEY: randomBytes(32).toString('base64'),
  };

  for (const file of files) {
    const current = existing.find(({ path }) => path === file.path);
    if (current) {
      const missing = Object.keys(parseEnv(file.example)).filter((key) => !(key in current.values));
      log(`${file.name}: already exists, not changed`);
      if (missing.length > 0) log(`  add from .env.example: ${missing.join(', ')}`);
      continue;
    }
    const content = file.example.replace(/^(\w+)=$/gm, (line, key) => line + (secrets[key] ?? ''));
    // Readable by the owner only; "wx" fails instead of overwriting.
    writeFileSync(file.path, content, { mode: 0o600, flag: 'wx' });
    log(`${file.name}: created`);
  }

  const tokens = files.map((file) => parseEnv(readFileSync(file.path, 'utf8')).SERVICE_TOKEN);
  if (tokens[0] !== tokens[1]) log('Warning: SERVICE_TOKEN differs between apps/api and apps/bot');
}

function enableGitHooks(root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  let current = '';
  try {
    current = git('config', '--get', 'core.hooksPath');
  } catch {
    // Not set.
  }
  if (current === '.githooks') return;
  if (current) {
    console.log(`Warning: git hooks already use "${current}", secret check is not enabled`);
    return;
  }
  git('config', '--local', 'core.hooksPath', '.githooks');
  console.log('git hooks: enabled, commits are checked for secrets');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(import.meta.dirname, '..');
  setupEnv(root);
  enableGitHooks(root);
  console.log('Set BOT_TOKEN in apps/bot/.env if it is empty (get it from @BotFather).');
}
