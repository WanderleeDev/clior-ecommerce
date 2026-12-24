import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SubscriptionRepositoryPort } from './application/ports/out/subscription-repository.port';
import { PolarPort } from './application/ports/out/polar.port';
import { PrismaSubscriptionRepository } from './infrastructure/adapters/out/persistence/prisma-subscription.repository';
import { MockPolarAdapter } from './infrastructure/adapters/out/polar/mock-polar.adapter';
import { PolarAdapter } from './infrastructure/adapters/out/polar/polar.adapter';
import { SubscriptionService } from './application/services/subscription.service';
import { SubscriptionController } from './infrastructure/adapters/in/http/subscription.controller';
import { WebhookController } from './infrastructure/adapters/in/http/webhook.controller';
import { JwtAuth } from './infrastructure/adapters/out/security/jwt-auth.provider';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    AuthenticationModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        allowInMemoryStorage: true,
        accessToken: {
          key: config.getOrThrow<string>('JWT_SECRET'),
          issuer: 'http://localhost:3001',
          audience: 'clior-app',
          ttl: '15m',
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [SubscriptionController, WebhookController],
  providers: [
    { provide: SubscriptionRepositoryPort, useClass: PrismaSubscriptionRepository },
    {
      provide: PolarPort,
      useFactory: (config: ConfigService) => {
        const token = config.get<string>('POLAR_ACCESS_TOKEN');
        return token ? new PolarAdapter(config) : new MockPolarAdapter();
      },
      inject: [ConfigService],
    },
    SubscriptionService,
    JwtAuth,
  ],
})
export class SubscriptionsModule {}