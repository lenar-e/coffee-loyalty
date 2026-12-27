import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { MarketingModule } from '../marketing/marketing.module';
import { NotificationsModule } from '../notifications/notifications.module';

/** Administrator permissions, statistics, campaign control, audit log. */
@Module({ imports: [CustomersModule, MarketingModule, NotificationsModule] })
export class AdminModule {}
