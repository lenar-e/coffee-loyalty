import { Module } from '@nestjs/common';
import { QuickRestoModule } from '../quick-resto/quick-resto.module';

/** Telegram users, links to Quick Resto customers, marketing consent. */
@Module({ imports: [QuickRestoModule] })
export class CustomersModule {}
