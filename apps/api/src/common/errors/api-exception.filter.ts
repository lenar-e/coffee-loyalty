import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Injectable,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import type { ApiErrorDto } from './api-error.dto';
import { API_ERRORS, type ApiErrorCode, ApiException } from './api.exception';

function codeForStatus(status: number): ApiErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 503) return 'SERVICE_UNAVAILABLE';
  return status < 500 ? 'REQUEST_REJECTED' : 'INTERNAL_ERROR';
}

/** Gives every error the same shape and keeps internal details out of the response. */
@Catch()
@Injectable()
export class ApiExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    logger.setContext(ApiExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const known = exception instanceof ApiException ? exception : undefined;
    const code = known?.code ?? codeForStatus(status);

    if (status === 500) {
      this.logger.error({ err: exception }, 'Unhandled error');
    }
    if (response.headersSent) {
      response.end();
      return;
    }

    // Messages of other exceptions may repeat parts of the request, so they are not returned.
    const body: ApiErrorDto = {
      code,
      message: API_ERRORS[code][1],
      requestId: request.id as string,
      ...(known?.details && { details: known.details }),
    };
    response.status(status).json(body);
  }
}
