import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';

/** Outgoing Telegram messages and their delivery status. */
@Module({ imports: [CustomersModule] })
export class NotificationsModule {}
