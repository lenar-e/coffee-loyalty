import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { CommonModule } from './common/common.module';
import { httpLogOptions } from './common/logging/logger.options';
import { Env, validateEnv } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { AdminModule } from './modules/admin/admin.module';
import { CustomersModule } from './modules/customers/customers.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { MarketingModule } from './modules/marketing/marketing.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { QuickRestoModule } from './modules/quick-resto/quick-resto.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: httpLogOptions(config.get('LOG_LEVEL', { infer: true })),
      }),
    }),
    CommonModule,
    PrismaModule,
    HealthModule,
    QuickRestoModule,
    CustomersModule,
    LoyaltyModule,
    NotificationsModule,
    MarketingModule,
    AdminModule,
  ],
})
export class AppModule {}
