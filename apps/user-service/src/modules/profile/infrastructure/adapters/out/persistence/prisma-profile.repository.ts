import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ProfileRepositoryPort } from 'src/modules/profile/application/ports/out/profile-repository.port';
import type { Profile } from 'src/modules/profile/domain/models/profile';

@Injectable()
export class PrismaProfileRepository extends ProfileRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toDomain(row: any): Profile {
    return { userId: row.userId, name: row.name, petType: row.petType, createdAt: row.createdAt, updatedAt: row.updatedAt };
  }

  async findByUserId(userId: string): Promise<Profile | null> {
    const row = await this.prisma.profile.findUnique({ where: { userId } });
    return row ? this.toDomain(row) : null;
  }

  async create(userId: string, name: string): Promise<Profile> {
    const row = await this.prisma.profile.create({ data: { userId, name } });
    return this.toDomain(row);
  }

  async update(userId: string, data: { name?: string; petType?: string | null }): Promise<Profile | null> {
    try {
      const row = await this.prisma.profile.update({ where: { userId }, data });
      return this.toDomain(row);
    } catch {
      return null;
    }
  }
}