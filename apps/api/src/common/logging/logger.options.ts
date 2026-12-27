import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Options } from 'pino-http';
import { maskSensitive } from './mask-sensitive';

export const REQUEST_ID_HEADER = 'X-Request-Id';

/** Takes the ID from the bot, so one ID links the logs of both apps. */
function requestId(req: IncomingMessage, res: ServerResponse): string {
  const received = req.headers[REQUEST_ID_HEADER.toLowerCase()];
  // UUID only: anything else could smuggle arbitrary text into the logs.
  const id =
    typeof received === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(received)
      ? received
      : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

export function httpLogOptions(level: string): Options {
  return {
    level,
    genReqId: requestId,
    autoLogging: { ignore: (req) => req.url?.startsWith('/health') ?? false },
    serializers: {
      // Headers, body and query string are left out on purpose: they may hold secrets and
      // personal data.
      req: (req: { id: unknown; method: string; url: string }) => ({
        id: req.id,
        method: req.method,
        path: req.url.split('?')[0],
      }),
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      // Only these fields: libraries attach requests, queries and configs to their errors.
      err: (err: { type: string; message: string; stack: string }) => ({
        type: err.type,
        message: maskSensitive(err.message),
        stack: maskSensitive(err.stack),
      }),
    },
  };
}
