import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PaymentRepositoryPort } from './application/ports/out/payment-repository.port';
import { PaymentProviderPort } from './application/ports/out/payment-provider.port';
import { PrismaPaymentRepository } from './infrastructure/adapters/out/persistence/prisma-payment.repository';
import { MockPaymentAdapter } from './infrastructure/adapters/out/provider/mock-payment.adapter';
import { CulqiAdapter } from './infrastructure/adapters/out/provider/culqi.adapter';
import { PaymentService } from './application/services/payment.service';
import { PaymentController } from './infrastructure/adapters/in/http/payment.controller';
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
  controllers: [PaymentController],
  providers: [
    { provide: PaymentRepositoryPort, useClass: PrismaPaymentRepository },
    {
      provide: PaymentProviderPort,
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('PAYMENT_PROVIDER', 'mock');
        if (provider === 'culqi') return new CulqiAdapter(config);
        return new MockPaymentAdapter();
      },
      inject: [ConfigService],
    },
    PaymentService,
    JwtAuth,
  ],
})
export class PaymentsModule {}