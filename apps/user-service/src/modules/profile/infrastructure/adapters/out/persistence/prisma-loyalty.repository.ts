import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { LoyaltyRepositoryPort } from 'src/modules/profile/application/ports/out/loyalty-repository.port';
import type { LoyaltyAccount, LoyaltyTransaction, LoyaltyTransactionType } from 'src/modules/profile/domain/models/loyalty';

@Injectable()
export class PrismaLoyaltyRepository extends LoyaltyRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toAccount(r: any): LoyaltyAccount {
    return { userId: r.userId, balance: r.balance, createdAt: r.createdAt, updatedAt: r.updatedAt };
  }
  private toTx(r: any): LoyaltyTransaction {
    return {
      id: r.id, userId: r.userId, type: r.type as LoyaltyTransactionType, points: r.points,
      orderId: r.orderId, tier: r.tier, description: r.description, createdAt: r.createdAt,
    };
  }

  async getAccount(userId: string): Promise<LoyaltyAccount | null> {
    const r = await this.prisma.loyaltyAccount.findUnique({ where: { userId } });
    return r ? this.toAccount(r) : null;
  }

  async ensureAccount(userId: string): Promise<LoyaltyAccount> {
    const existing = await this.getAccount(userId);
    if (existing) return existing;
    const r = await this.prisma.loyaltyAccount.create({ data: { userId, balance: 0 } });
    return this.toAccount(r);
  }

  async listTransactions(userId: string): Promise<LoyaltyTransaction[]> {
    const rows = await this.prisma.loyaltyTransaction.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => this.toTx(r));
  }

  async addTransaction(input: {
    userId: string; type: LoyaltyTransactionType; points: number;
    orderId?: string | null; tier?: string | null; description?: string | null;
  }): Promise<LoyaltyTransaction> {
    const r = await this.prisma.loyaltyTransaction.create({
      data: {
        userId: input.userId, type: input.type, points: input.points,
        orderId: input.orderId ?? null, tier: input.tier ?? null, description: input.description ?? null,
      },
    });
    return this.toTx(r);
  }

  async applyEarn(userId: string, points: number, meta: { orderId?: string; tier?: string; description?: string }): Promise<LoyaltyAccount> {
    await this.ensureAccount(userId);
    const [account] = await this.prisma.$transaction([
      this.prisma.loyaltyAccount.update({ where: { userId }, data: { balance: { increment: points } } }),
      this.prisma.loyaltyTransaction.create({
        data: { userId, type: 'earn', points, orderId: meta.orderId ?? null, tier: meta.tier ?? null, description: meta.description ?? null },
      }),
    ]);
    return this.toAccount(account);
  }

  async applyRedeem(userId: string, points: number, meta: { orderId?: string; description?: string }): Promise<LoyaltyAccount> {
    const [account] = await this.prisma.$transaction([
      this.prisma.loyaltyAccount.update({ where: { userId }, data: { balance: { decrement: points } } }),
      this.prisma.loyaltyTransaction.create({
        data: { userId, type: 'redeem', points: -points, orderId: meta.orderId ?? null, description: meta.description ?? null },
      }),
    ]);
    return this.toAccount(account);
  }
}