import { createHash, timingSafeEqual } from 'node:crypto';
import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Env } from '../../config/env.validation';
import { ApiException } from '../errors/api.exception';
import { IS_PUBLIC } from './public.decorator';

const sha256 = (value: string) => createHash('sha256').update(value).digest();

/** Lets in only the bot: requests must carry the shared service token. */
@Injectable()
export class ServiceTokenGuard implements CanActivate {
  private readonly expected: Buffer;

  constructor(
    private readonly reflector: Reflector,
    config: ConfigService<Env, true>,
  ) {
    this.expected = sha256(config.get('SERVICE_TOKEN', { infer: true }));
  }

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const header = context.switchToHttp().getRequest<Request>().headers.authorization;
    const token = /^Bearer (\S+)$/i.exec(header ?? '')?.[1];
    // Hashes have equal length, so the comparison time does not depend on the token.
    if (!token || !timingSafeEqual(sha256(token), this.expected)) {
      throw new ApiException('UNAUTHORIZED');
    }
    return true;
  }
}
