export interface Config {
  botToken: string;
  apiUrl: string;
  serviceToken: string;
  logLevel: string;
}

const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const botToken = env.BOT_TOKEN ?? '';
  const apiUrl = env.API_URL ?? '';
  const serviceToken = env.SERVICE_TOKEN ?? '';
  const logLevel = env.LOG_LEVEL || 'info';

  // Report rules only: the values may be secrets.
  const errors: string[] = [];
  if (!botToken) errors.push('BOT_TOKEN is required');
  if (!/^https?:$/.test(URL.parse(apiUrl)?.protocol ?? '')) {
    errors.push('API_URL must be an http(s) URL');
  }
  if (serviceToken.length < 32) errors.push('SERVICE_TOKEN must have at least 32 characters');
  if (!LOG_LEVELS.includes(logLevel)) {
    errors.push(`LOG_LEVEL must be one of: ${LOG_LEVELS.join(', ')}`);
  }
  if (errors.length > 0) {
    throw new Error(`Invalid environment: ${errors.join('; ')}`);
  }

  return { botToken, apiUrl, serviceToken, logLevel };
}
