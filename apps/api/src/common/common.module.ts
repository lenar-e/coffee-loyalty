import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import type { ValidationError } from 'class-validator';
import { ServiceTokenGuard } from './auth/service-token.guard';
import { ApiExceptionFilter } from './errors/api-exception.filter';
import { ApiException } from './errors/api.exception';

function brokenRules(errors: ValidationError[], parent = ''): string[] {
  return errors.flatMap((error) => {
    const path = parent + error.property;
    const own = Object.keys(error.constraints ?? {}).map((rule) => `${path}: ${rule}`);
    return [...own, ...brokenRules(error.children ?? [], `${path}.`)];
  });
}

/** Rules that apply to every route: access, validation, errors. */
@Module({
  providers: [
    { provide: APP_GUARD, useClass: ServiceTokenGuard },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
          exceptionFactory: (errors) => new ApiException('VALIDATION_FAILED', brokenRules(errors)),
        }),
    },
  ],
})
export class CommonModule {}
