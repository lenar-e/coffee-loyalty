import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { QuickRestoModule } from '../quick-resto/quick-resto.module';

/** Bonus balance, purchase history and sync, last purchase date. */
@Module({ imports: [CustomersModule, QuickRestoModule] })
export class LoyaltyModule {}
