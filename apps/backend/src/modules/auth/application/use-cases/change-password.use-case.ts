import { BadRequestException, Injectable } from '@nestjs/common';
import { isStrongPassword } from 'class-validator';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { PASSWORD_RESET_POLICY } from '../../domain/utils/password-policy';
import { PasswordHasherPort } from '../ports/out/password-hasher.port';
import { RefreshSessionPort } from '../ports/out/refresh-session.port';
import { UserRepositoryPort } from '../ports/out/user-repository.port';
import { ChangePasswordPort } from '../ports/in/auth-flow.ports';

@Injectable()
export class ChangePasswordUseCase extends ChangePasswordPort {
  constructor(
    private readonly users: UserRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly sessions: RefreshSessionPort,
  ) {
    super();
  }

  async execute(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    if (!isStrongPassword(newPassword, PASSWORD_RESET_POLICY)) {
      throw new BadRequestException('Password does not meet the security policy');
    }

    const user = await this.users.findById(userId);
    if (!user) throw new UserNotFoundError();

    const stored = await this.users.findByEmail(user.email);
    if (!stored) throw new UserNotFoundError();

    const valid = await this.passwordHasher.verify(stored.passwordHash, currentPassword);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    await this.users.updatePassword(userId, await this.passwordHasher.hash(newPassword));
    await this.sessions.revokeAllForUser(userId);
  }
}
