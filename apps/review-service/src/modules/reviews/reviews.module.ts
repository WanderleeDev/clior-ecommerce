import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { PrismaModule } from '../../prisma/prisma.module';
import { ReviewsController } from './infrastructure/adapters/in/http/reviews.controller';
import { ReviewService } from './application/services/review.service';
import { ReviewRepositoryPort } from './application/ports/out/review-repository.port';
import {
  OrderVerificationPort, ProductCatalogPort, IdentityPort,
} from './application/ports/out/external-clients.port';
import { PrismaReviewRepository } from './infrastructure/adapters/out/persistence/prisma-review.repository';
import { JwtAuth } from './infrastructure/adapters/out/security/jwt-auth.provider';
import {
  MockOrderVerificationClient, HttpOrderVerificationClient,
  MockProductCatalogClient, HttpProductCatalogClient,
  MockIdentityClient, HttpIdentityClient,
} from './infrastructure/adapters/out/clients/external.clients';

const useMocks = (config: ConfigService) =>
  config.get<string>('NODE_ENV') === 'test' || config.get<string>('REVIEW_MOCK') === 'true';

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
  controllers: [ReviewsController],
  providers: [
    ReviewService,
    JwtAuth,
    { provide: ReviewRepositoryPort, useClass: PrismaReviewRepository },
    {
      provide: OrderVerificationPort,
      inject: [ConfigService],
      useFactory: (c: ConfigService) => useMocks(c) ? new MockOrderVerificationClient() : new HttpOrderVerificationClient(c),
    },
    {
      provide: ProductCatalogPort,
      inject: [ConfigService],
      useFactory: (c: ConfigService) => useMocks(c) ? new MockProductCatalogClient() : new HttpProductCatalogClient(c),
    },
    {
      provide: IdentityPort,
      inject: [ConfigService],
      useFactory: (c: ConfigService) => useMocks(c) ? new MockIdentityClient() : new HttpIdentityClient(c),
    },
  ],
})
export class ReviewsModule {}
