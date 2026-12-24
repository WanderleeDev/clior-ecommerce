import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, EmailVerificationHandler, type EmailVerificationLink } from '@nestjs/authentication';
import { EventBusPort } from 'src/modules/auth/application/ports/out/event-bus.port';
import { UserRepositoryPort } from 'src/modules/auth/application/ports/out/user-repository.port';

@Injectable()
export class EmailVerificationMailHandler extends EmailVerificationHandler {
  constructor(
    private readonly userRepository: UserRepositoryPort,
    private readonly eventBus: EventBusPort,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('emailVerification', this);
  }

  async send(link: EmailVerificationLink) {
    this.eventBus.publish('email.verification.requested', link);
  }

  markVerified(userId: string, email: string) {
    return this.userRepository.markEmailVerified(userId, email);
  }
}