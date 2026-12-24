import type { Profile } from '../../../domain/models/profile';

export abstract class ProfileRepositoryPort {
  abstract findByUserId(userId: string): Promise<Profile | null>;
  abstract create(userId: string, name: string): Promise<Profile>;
  abstract update(userId: string, data: { name?: string; petType?: string | null }): Promise<Profile | null>;
}