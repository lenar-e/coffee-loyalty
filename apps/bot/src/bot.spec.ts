import type { BotConfig, Context } from 'grammy';
import type { Update } from 'grammy/types';
import pino from 'pino';
import { createBot } from './bot';
import { loadConfig } from './config';

const botInfo = {
  id: 1,
  is_bot: true,
  first_name: 'Test',
  username: 'test_bot',
} as BotConfig<Context>['botInfo'];

const startUpdate: Update = {
  update_id: 1,
  message: {
    message_id: 1,
    date: 0,
    chat: { id: 42, type: 'private', first_name: 'User' },
    from: { id: 42, is_bot: false, first_name: 'User' },
    text: '/start',
    entities: [{ type: 'bot_command', offset: 0, length: 6 }],
  },
};

describe('bot', () => {
  it('replies to /start', async () => {
    const bot = createBot('1:test', pino({ level: 'silent' }), { botInfo });
    const calls: { method: string; payload: unknown }[] = [];
    bot.api.config.use((_prev, method, payload) => {
      calls.push({ method, payload });
      return Promise.resolve({ ok: true, result: true } as never);
    });

    await bot.handleUpdate(startUpdate);

    expect(calls).toEqual([
      { method: 'sendMessage', payload: expect.objectContaining({ chat_id: 42 }) as unknown },
    ]);
  });
});

describe('loadConfig', () => {
  it('requires a token', () => {
    expect(() => loadConfig({})).toThrow('BOT_TOKEN');
  });
});
