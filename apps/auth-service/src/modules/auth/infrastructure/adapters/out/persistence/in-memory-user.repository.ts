import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { UserRepositoryPort } from '../../../../application/ports/out/user-repository.port';
import type { User } from '../../../../domain/models/user';

interface UserRow extends User {
  passwordHash: string | null;
}

const normalize = (email: string) => email.trim().normalize('NFC').toLowerCase();
const toUser = ({ id, email, emailVerified, roles, name, createdAt }: UserRow): User => ({
  id, email, emailVerified, roles: [...roles], name, createdAt,
});

@Injectable()
export class InMemoryUserRepository extends UserRepositoryPort {
  private readonly rows = new Map<string, UserRow>();

  async create(email: string, opts?: { passwordHash?: string | null; emailVerified?: boolean; name?: string }): Promise<User> {
    const row: UserRow = {
      id: randomUUID(),
      email: normalize(email),
      emailVerified: opts?.emailVerified ?? false,
      roles: ['customer'],
      passwordHash: opts?.passwordHash ?? null,
      name: opts?.name,
      createdAt: new Date(),
    };
    this.rows.set(row.id, row);
    return toUser(row);
  }

  async findById(id: string): Promise<User | null> {
    const row = this.rows.get(id);
    return row ? toUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = this.findRow(email);
    return row ? toUser(row) : null;
  }

  async findCredentials(email: string): Promise<{ user: User; passwordHash: string | null } | null> {
    const row = this.findRow(email);
    return row ? { user: toUser(row), passwordHash: row.passwordHash } : null;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    const row = this.rows.get(id);
    if (row) row.passwordHash = passwordHash;
  }

  async markEmailVerified(id: string, email: string): Promise<boolean> {
    const row = this.rows.get(id);
    if (!row || row.email !== normalize(email)) return false;
    row.emailVerified = true;
    return true;
  }

  private findRow(email: string) {
    const normalized = normalize(email);
    return [...this.rows.values()].find((r) => r.email === normalized);
  }
}