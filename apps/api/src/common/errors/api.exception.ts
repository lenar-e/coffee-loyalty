import { HttpException } from '@nestjs/common';

/** Error codes are part of the contract with the bot: add new ones, do not rename. */
export const API_ERRORS = {
  VALIDATION_FAILED: [400, 'Request is invalid'],
  INVALID_TELEGRAM_USER: [400, 'Telegram user ID is missing or invalid'],
  UNAUTHORIZED: [401, 'Service token is missing or invalid'],
  FORBIDDEN: [403, 'Not allowed'],
  NOT_FOUND: [404, 'Not found'],
  REQUEST_REJECTED: [400, 'Request cannot be processed'],
  INTERNAL_ERROR: [500, 'Internal error'],
  SERVICE_UNAVAILABLE: [503, 'Service is temporarily unavailable'],
} as const satisfies Record<string, readonly [status: number, message: string]>;

export type ApiErrorCode = keyof typeof API_ERRORS;

/** The only exception whose content is shown to the client. */
export class ApiException extends HttpException {
  constructor(
    readonly code: ApiErrorCode,
    readonly details?: string[],
  ) {
    const [status, message] = API_ERRORS[code];
    super(message, status);
  }
}
