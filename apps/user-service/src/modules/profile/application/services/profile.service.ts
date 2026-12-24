import { Injectable } from '@nestjs/common';
import { ProfileRepositoryPort } from '../ports/out/profile-repository.port';
import type { Profile } from '../../domain/models/profile';

@Injectable()
export class ProfileService {
  constructor(private readonly repo: ProfileRepositoryPort) {}

  async get(userId: string): Promise<Profile | null> {
    return this.repo.findByUserId(userId);
  }

  async create(userId: string, name: string): Promise<Profile> {
    return this.repo.create(userId, name);
  }

  async update(userId: string, data: { name?: string; petType?: string | null }): Promise<Profile | null> {
    return this.repo.update(userId, data);
  }
}