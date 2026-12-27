import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { NotificationsModule } from '../notifications/notifications.module';

/** Campaigns, audience selection, schedule, frequency limits. */
@Module({ imports: [CustomersModule, LoyaltyModule, NotificationsModule] })
export class MarketingModule {}
