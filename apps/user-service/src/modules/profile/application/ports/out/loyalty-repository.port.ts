import type { LoyaltyAccount, LoyaltyTransaction, LoyaltyTransactionType } from '../../../domain/models/loyalty';

export abstract class LoyaltyRepositoryPort {
  abstract getAccount(userId: string): Promise<LoyaltyAccount | null>;
  abstract ensureAccount(userId: string): Promise<LoyaltyAccount>;
  abstract listTransactions(userId: string): Promise<LoyaltyTransaction[]>;
  abstract addTransaction(input: {
    userId: string;
    type: LoyaltyTransactionType;
    points: number;
    orderId?: string | null;
    tier?: string | null;
    description?: string | null;
  }): Promise<LoyaltyTransaction>;
  abstract applyEarn(userId: string, points: number, meta: { orderId?: string; tier?: string; description?: string }): Promise<LoyaltyAccount>;
  abstract applyRedeem(userId: string, points: number, meta: { orderId?: string; description?: string }): Promise<LoyaltyAccount>;
}