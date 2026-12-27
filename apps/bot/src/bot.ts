import { Bot, type BotConfig, type Context } from 'grammy';
import type { Logger } from 'pino';
import { startCommand } from './commands/start';

export function createBot(token: string, logger: Logger, options?: BotConfig<Context>): Bot {
  const bot = new Bot(token, options);

  bot.use(startCommand);

  // Without this handler grammY stops the bot on the first error.
  bot.catch(({ ctx, error }) => {
    // Log the id only: an update contains personal data.
    logger.error(
      {
        updateId: ctx.update.update_id,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      'Failed to handle update',
    );
  });

  return bot;
}
