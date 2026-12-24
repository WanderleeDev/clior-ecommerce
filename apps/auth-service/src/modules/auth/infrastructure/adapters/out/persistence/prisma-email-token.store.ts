import { Injectable } from '@nestjs/common';
import { AuthenticationStorage } from '@nestjs/authentication';
import { PrismaService } from 'src/prisma/prisma.service';
import type { EmailTokenPurpose, EmailTokenRecord, EmailTokenStore } from '@nestjs/authentication';

@Injectable()
export class PrismaEmailTokenStore implements EmailTokenStore {
  constructor(private readonly prisma: PrismaService, storage: AuthenticationStorage) {
    storage.registerSource({ emailTokens: this });
  }

  private toRecord(row: any): EmailTokenRecord {
    return {
      id: row.tokenHash,
      purpose: row.type === 'password_reset' ? 'password-reset' : 'email-verification',
      userId: row.userId,
      email: row.email,
      fingerprint: row.fingerprint ?? undefined,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
    };
  }

  private toType(purpose: EmailTokenPurpose): string {
    return purpose === 'password-reset' ? 'password_reset' : 'email_verification';
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.prisma.authToken.create({
      data: {
        userId: record.userId,
        type: this.toType(record.purpose),
        tokenHash: record.id,
        email: record.email,
        fingerprint: record.fingerprint,
        expiresAt: record.expiresAt,
      },
    });
    // bound the store: drop expired tokens
    await this.prisma.authToken.deleteMany({ where: { expiresAt: { lte: record.createdAt } } });
  }

  async consumeEmailToken(id: string, purpose: EmailTokenPurpose): Promise<EmailTokenRecord | undefined> {
    const type = this.toType(purpose);
    const row = await this.prisma.authToken.findUnique({ where: { tokenHash: id } });
    if (!row || row.type !== type) return undefined;
    const result = await this.prisma.authToken.deleteMany({ where: { tokenHash: id, type } });
    if (result.count !== 1) return undefined;
    return this.toRecord(row);
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.prisma.authToken.deleteMany({ where: { userId, type: this.toType(purpose) } });
  }
}