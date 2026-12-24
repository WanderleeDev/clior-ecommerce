import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AuthModule } from '../modules/auth/auth.module';
import { HealthModule } from '../health/health.module';
import { validateEnvironment } from '../config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    EventEmitterModule.forRoot(),
    HealthModule,
    AuthenticationModule.forRootAsync({
      useFactory: () => ({
        allowInMemoryStorage: true,
        session: { absoluteTtl: '14d', idleTtl: '3d' },
        accessToken: {
          key: process.env.JWT_SECRET ?? 'dev-secret-at-least-32-chars-long!!',
          issuer: 'http://localhost:3001',
          audience: 'clior-app',
          ttl: '15m',
        },
        emailVerification: { url: 'http://localhost:4200/verificar' },
        passwordReset: { url: 'http://localhost:4200/restablecer' },
      }),
    }),
    AuthModule,
  ],
})
export class AppModule {}