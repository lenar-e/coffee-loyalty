import { loadConfig } from './config';

const valid = {
  BOT_TOKEN: '1:test',
  API_URL: 'http://localhost:3000',
  SERVICE_TOKEN: 'x'.repeat(32),
};

describe('loadConfig', () => {
  it('reads the environment and applies defaults', () => {
    expect(loadConfig(valid)).toEqual({
      botToken: '1:test',
      apiUrl: 'http://localhost:3000',
      serviceToken: 'x'.repeat(32),
      logLevel: 'info',
    });
  });

  it.each(['BOT_TOKEN', 'API_URL', 'SERVICE_TOKEN'])('requires %s', (name) => {
    expect(() => loadConfig({ ...valid, [name]: '' })).toThrow(name);
    expect(() => loadConfig({ ...valid, [name]: undefined })).toThrow(name);
  });

  it('rejects wrong formats without showing the values', () => {
    const load = () => loadConfig({ API_URL: 'ftp://s3cret', LOG_LEVEL: 'loud' });
    expect(load).toThrow(/API_URL.*LOG_LEVEL/);
    expect(load).not.toThrow(/s3cret/);
  });
});
