import { ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UserRepositoryPort } from '../ports/out/user-repository.port';
import type { User } from '../../domain/models/user';

@Injectable()
export class CredentialsService {
  constructor(private readonly userRepository: UserRepositoryPort, private readonly passwordHasher: PasswordHasher) {}

  async register(email: string, password: string, name?: string): Promise<User> {
    if (await this.userRepository.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }
    return this.userRepository.create(email, {
      passwordHash: await this.passwordHasher.hash(password),
      name,
    });
  }

  async verify(email: string, password: string): Promise<User | null> {
    const found = await this.userRepository.findCredentials(email);
    const valid = await this.passwordHasher.verify(password, found?.passwordHash ?? null);
    if (!valid || !found) return null;
    if (this.passwordHasher.needsRehash(found.passwordHash!)) {
      await this.userRepository.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }
    return found.user;
  }
}