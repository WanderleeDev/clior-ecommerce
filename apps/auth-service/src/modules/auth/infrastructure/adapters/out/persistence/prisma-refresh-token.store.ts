import { Injectable } from '@nestjs/common';
import { AuthenticationStorage } from '@nestjs/authentication';
import { PrismaService } from 'src/prisma/prisma.service';
import type { RefreshTokenRecord, RefreshTokenStore } from '@nestjs/authentication';

@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(private readonly prisma: PrismaService, storage: AuthenticationStorage) {
    storage.registerSource({ refreshTokens: this });
  }

  private toRecord(row: any): RefreshTokenRecord {
    return {
      id: row.tokenHash,
      familyId: row.familyId,
      userId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      familyExpiresAt: row.familyExpiresAt,
      usedAt: row.usedAt ?? undefined,
      claims: (row.claims as Record<string, unknown>) ?? undefined,
    };
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.prisma.refreshSession.findUnique({ where: { tokenHash: id } });
    return row ? this.toRecord(row) : undefined;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.prisma.refreshSession.create({
      data: {
        userId: record.userId,
        familyId: record.familyId,
        tokenHash: record.id,
        expiresAt: record.expiresAt,
        familyExpiresAt: record.familyExpiresAt,
        claims: (record.claims ?? undefined) as any,
      },
    });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const result = await this.prisma.refreshSession.updateMany({
      where: { tokenHash: id, usedAt: null },
      data: { usedAt: at },
    });
    return result.count === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.prisma.revokedRefreshFamily.upsert({
      where: { familyId },
      update: {},
      create: { familyId },
    });
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const row = await this.prisma.revokedRefreshFamily.findUnique({ where: { familyId } });
    return !!row;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const families = await this.prisma.refreshSession.findMany({
      where: { userId },
      select: { familyId: true },
      distinct: ['familyId'],
    });
    for (const f of families) {
      await this.revokeRefreshTokenFamily(f.familyId);
    }
  }
}