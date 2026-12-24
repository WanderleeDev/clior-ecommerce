import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserRepositoryPort } from 'src/modules/auth/application/ports/out/user-repository.port';
import type { User } from 'src/modules/auth/domain/models/user';

@Injectable()
export class PrismaUserRepository extends UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toDomain(row: any): User {
    return {
      id: row.id,
      email: row.email,
      emailVerified: row.emailVerifiedAt != null,
      roles: [row.role],
      name: row.name ?? undefined,
      createdAt: row.createdAt,
    };
  }

  async create(email: string, opts?: { passwordHash?: string | null; emailVerified?: boolean; name?: string }): Promise<User> {
    const row = await this.prisma.user.create({
      data: {
        email: email.trim().normalize('NFC').toLowerCase(),
        passwordHash: opts?.passwordHash ?? '',
        name: opts?.name,
        emailVerifiedAt: opts?.emailVerified ? new Date() : null,
      },
    });
    return this.toDomain(row);
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email: email.trim().normalize('NFC').toLowerCase() } });
    return row ? this.toDomain(row) : null;
  }

  async findCredentials(email: string): Promise<{ user: User; passwordHash: string | null } | null> {
    const row = await this.prisma.user.findUnique({ where: { email: email.trim().normalize('NFC').toLowerCase() } });
    if (!row) return null;
    return { user: this.toDomain(row), passwordHash: row.passwordHash };
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
  }

  async markEmailVerified(id: string, email: string): Promise<boolean> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    if (!row || row.email !== email.trim().normalize('NFC').toLowerCase()) return false;
    await this.prisma.user.update({ where: { id }, data: { emailVerifiedAt: new Date() } });
    return true;
  }
}