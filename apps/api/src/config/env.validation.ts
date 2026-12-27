import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsTimeZone,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export enum QuickRestoMode {
  Fake = 'fake',
  Live = 'live',
}

const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'];
const BASE64_32_BYTES = /^[A-Za-z0-9+/]{43}=$/;

const isLive = (env: Env) => env.QUICK_RESTO_MODE === QuickRestoMode.Live;

export class Env {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsIn(LOG_LEVELS)
  LOG_LEVEL: string = 'info';

  @IsUrl({ protocols: ['postgresql', 'postgres'], require_protocol: true, require_tld: false })
  DATABASE_URL!: string;

  @MinLength(32)
  SERVICE_TOKEN!: string;

  @Matches(BASE64_32_BYTES, { message: '$property must be 32 bytes in base64' })
  PHONE_ENCRYPTION_KEY!: string;

  @Matches(BASE64_32_BYTES, { message: '$property must be 32 bytes in base64' })
  PHONE_HASH_KEY!: string;

  @IsEnum(QuickRestoMode)
  QUICK_RESTO_MODE!: QuickRestoMode;

  @ValidateIf(isLive)
  @IsUrl({ protocols: ['https'], require_protocol: true })
  QUICK_RESTO_URL?: string;

  @ValidateIf(isLive)
  @IsNotEmpty()
  QUICK_RESTO_LOGIN?: string;

  @ValidateIf(isLive)
  @IsNotEmpty()
  QUICK_RESTO_PASSWORD?: string;

  // Implicit conversion would turn the string "false" into true, so read the raw value.
  @Transform(({ obj }: { obj: Record<string, unknown> }) => {
    const raw = obj.MESSAGING_ENABLED;
    return raw === 'true' ? true : raw === 'false' ? false : raw;
  })
  @IsBoolean({ message: '$property must be true or false' })
  MESSAGING_ENABLED: boolean = false;

  @ValidateIf((env: Env) => env.MESSAGING_ENABLED)
  @IsNotEmpty()
  BOT_TOKEN?: string;

  @Matches(/^(\d+(\s*,\s*\d+)*)?$/, { message: '$property must be numbers separated by commas' })
  ADMIN_TELEGRAM_IDS: string = '';

  @IsTimeZone()
  BUSINESS_TIMEZONE: string = 'Europe/Moscow';
}

export function validateEnv(raw: Record<string, unknown>): Env {
  // An empty value in .env means "not set".
  const present = Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== ''));
  const env = plainToInstance(Env, present, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });

  // Report rules only: the values may be secrets.
  const errors = validateSync(env).flatMap((e) => Object.values(e.constraints ?? {}));
  if (env.NODE_ENV === NodeEnv.Production && env.QUICK_RESTO_MODE === QuickRestoMode.Fake) {
    errors.push('QUICK_RESTO_MODE must not be fake in production');
  }
  if (errors.length > 0) {
    throw new Error(`Invalid environment: ${errors.join('; ')}`);
  }
  return env;
}
