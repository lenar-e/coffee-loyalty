import { Composer } from 'grammy';

// Registration through Request Contact is added in stage 8 (docs/tasks.md).
export const startCommand = new Composer();

startCommand.command('start', (ctx) =>
  ctx.reply(
    'Здравствуйте! Это бот программы лояльности кофейни. Скоро здесь появится регистрация.',
  ),
);
