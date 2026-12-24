import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { PrismaModule } from '../../prisma/prisma.module';
import { ReviewsController } from './infrastructure/adapters/in/http/reviews.controller';
import { ReviewService } from './application/services/review.service';
import { ReviewRepositoryPort } from './application/ports/out/review-repository.port';
import { PrismaReviewRepository } from './infrastructure/adapters/out/persistence/prisma-review.repository';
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
  controllers: [ReviewsController],
  providers: [
    ReviewService,
    JwtAuth,
    { provide: ReviewRepositoryPort, useClass: PrismaReviewRepository },
  ],
})
export class ReviewsModule {}
