import type { User } from '../../../domain/models/user';
export abstract class UserRepositoryPort {
  abstract create(
    email: string,
    opts?: { passwordHash?: string | null; emailVerified?: boolean; name?: string },
  ): Promise<User>;
  abstract findById(id: string): Promise<User | null>;
  abstract findByEmail(email: string): Promise<User | null>;
  abstract findCredentials(email: string): Promise<{ user: User; passwordHash: string | null } | null>;
  abstract updatePasswordHash(id: string, passwordHash: string): Promise<void>;
  abstract markEmailVerified(id: string, email: string): Promise<boolean>;
}