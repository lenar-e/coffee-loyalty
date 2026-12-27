export interface Config {
  botToken: string;
  logLevel: string;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  if (!env.BOT_TOKEN) {
    throw new Error('Invalid environment: BOT_TOKEN is required');
  }
  return { botToken: env.BOT_TOKEN, logLevel: env.LOG_LEVEL || 'info' };
}
