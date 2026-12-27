import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiException } from '../errors/api.exception';

export const TELEGRAM_USER_HEADER = 'X-Telegram-User-Id';

// Telegram guarantees that user IDs have at most 52 significant bits.
const MAX_TELEGRAM_ID = 2n ** 52n;

export function parseTelegramUserId(value: string | undefined): bigint {
  const id = value && /^[1-9]\d{0,15}$/.test(value) ? BigInt(value) : 0n;
  if (id === 0n || id >= MAX_TELEGRAM_ID) {
    throw new ApiException('INVALID_TELEGRAM_USER');
  }
  return id;
}

/**
 * ID of the Telegram user the bot acts for, as a bigint.
 * Safe to trust because ServiceTokenGuard has already checked that the request is from the bot.
 */
export const TelegramUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    parseTelegramUserId(context.switchToHttp().getRequest<Request>().header(TELEGRAM_USER_HEADER)),
  [
    // Adds the header to the OpenAPI description of the route.
    (target, key) => {
      const descriptor = key && Object.getOwnPropertyDescriptor(target, key);
      if (!descriptor) return;
      ApiHeader({
        name: TELEGRAM_USER_HEADER,
        description: 'Telegram ID of the user the bot acts for',
        required: true,
        schema: { type: 'string', pattern: '^[1-9]\\d{0,15}$', example: '123456789' },
      })(target, key, descriptor);
    },
  ],
);
