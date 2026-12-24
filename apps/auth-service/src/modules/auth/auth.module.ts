import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaModule } from '../../prisma/prisma.module';
import { UserRepositoryPort } from './application/ports/out/user-repository.port';
import { EventBusPort } from './application/ports/out/event-bus.port';
import { EmailSenderPort } from './application/ports/out/email-sender.port';
import { PrismaUserRepository } from './infrastructure/adapters/out/persistence/prisma-user.repository';
import { PrismaRefreshTokenStore } from './infrastructure/adapters/out/persistence/prisma-refresh-token.store';
import { PrismaEmailTokenStore } from './infrastructure/adapters/out/persistence/prisma-email-token.store';
import { NestEventBusAdapter } from './infrastructure/adapters/out/events/nest-event-bus.adapter';
import { CredentialsService } from './application/services/credentials.service';
import { JwtAuth } from './infrastructure/adapters/out/security/jwt-auth.provider';
import { EmailVerificationMailHandler } from './infrastructure/adapters/out/email/email-verification.handler';
import { PasswordResetMailHandler } from './infrastructure/adapters/out/email/password-reset.handler';
import { EmailListener } from './infrastructure/adapters/out/email/email.listener';
import { AuthController } from './infrastructure/adapters/in/http/auth.controller';
import { TokensController } from './infrastructure/adapters/in/http/tokens.controller';
import { MeController } from './infrastructure/adapters/in/http/me.controller';
import { EmailVerificationController } from './infrastructure/adapters/in/http/email-verification.controller';
import { PasswordResetController } from './infrastructure/adapters/in/http/password-reset.controller';
import { PasswordChangeController } from './infrastructure/adapters/in/http/password-change.controller';
import { PasswordChangeService } from './application/services/password-change.service';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [AuthController, TokensController, MeController, EmailVerificationController, PasswordResetController, PasswordChangeController],
  providers: [
    { provide: UserRepositoryPort, useClass: PrismaUserRepository },
    { provide: EventBusPort, useClass: NestEventBusAdapter },
    PrismaRefreshTokenStore,
    PrismaEmailTokenStore,
    CredentialsService,
    JwtAuth,
    EmailVerificationMailHandler,
    PasswordResetMailHandler,
    EmailListener,
    PasswordChangeService,
  ],
  exports: [UserRepositoryPort, EventBusPort],
})
export class AuthModule {}