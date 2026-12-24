import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, PasswordResetHandler, type PasswordResetLink } from '@nestjs/authentication';
import { EventBusPort } from 'src/modules/auth/application/ports/out/event-bus.port';
import { UserRepositoryPort } from 'src/modules/auth/application/ports/out/user-repository.port';

@Injectable()
export class PasswordResetMailHandler extends PasswordResetHandler {
  constructor(
    private readonly userRepository: UserRepositoryPort,
    private readonly eventBus: EventBusPort,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  async findUser(email: string) {
    const found = await this.userRepository.findCredentials(email);
    if (!found) return null;
    return { id: found.user.id, email: found.user.email, passwordHash: found.passwordHash };
  }

  async send(link: PasswordResetLink) {
    this.eventBus.publish('password.reset.requested', link);
  }

  updatePassword(userId: string, passwordHash: string) {
    return this.userRepository.updatePasswordHash(userId, passwordHash);
  }
}