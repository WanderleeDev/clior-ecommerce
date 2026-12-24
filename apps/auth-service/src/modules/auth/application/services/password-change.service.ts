import { BadRequestException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UserRepositoryPort } from '../ports/out/user-repository.port';
import { PrismaRefreshTokenStore } from '../../infrastructure/adapters/out/persistence/prisma-refresh-token.store';

@Injectable()
export class PasswordChangeService {
  constructor(
    private readonly userRepository: UserRepositoryPort,
    private readonly passwordHasher: PasswordHasher,
    private readonly refreshTokens: PrismaRefreshTokenStore,
  ) {}

  async change(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new BadRequestException('Current password is incorrect');

    const creds = await this.userRepository.findCredentials(user.email);
    const valid = await this.passwordHasher.verify(currentPassword, creds?.passwordHash ?? null);
    if (!valid || !creds) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      throw new BadRequestException('Password does not meet the security policy');
    }

    const nextHash = await this.passwordHasher.hash(newPassword);
    await this.userRepository.updatePasswordHash(userId, nextHash);
    // Revoke all refresh sessions so other devices/sessions must sign in again.
    await this.refreshTokens.revokeUserRefreshTokens(userId);
  }
}
