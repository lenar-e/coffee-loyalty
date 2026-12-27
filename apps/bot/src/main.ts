import pino from 'pino';
import { createBot } from './bot';
import { loadConfig } from './config';

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const logger = pino({ level: config.logLevel });
  const bot = createBot(config.botToken, logger);

  process.once('SIGINT', () => void bot.stop());
  process.once('SIGTERM', () => void bot.stop());

  await bot.start({
    onStart: ({ username }) => logger.info({ username }, 'Bot started'),
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
});
