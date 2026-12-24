import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from '../health/health.module';
import { SubscriptionsModule } from '../modules/subscriptions/subscriptions.module';
import { validateEnvironment } from '../config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    HealthModule,
    SubscriptionsModule,
  ],
})
export class AppModule {}