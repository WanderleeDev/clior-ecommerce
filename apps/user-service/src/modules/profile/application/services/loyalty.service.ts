import { BadRequestException, Injectable } from '@nestjs/common';
import { LoyaltyRepositoryPort } from '../ports/out/loyalty-repository.port';
import { TIER_MULTIPLIERS, type LoyaltyAccount, type LoyaltyTransaction } from '../../domain/models/loyalty';

@Injectable()
export class LoyaltyService {
  constructor(private readonly repo: LoyaltyRepositoryPort) {}

  private multiplierFor(tier?: string | null): number {
    if (!tier) return 1;
    const key = tier.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return TIER_MULTIPLIERS[key] ?? 1;
  }

  async getAccount(userId: string): Promise<LoyaltyAccount> {
    return this.repo.ensureAccount(userId);
  }

  listTransactions(userId: string): Promise<LoyaltyTransaction[]> {
    return this.repo.listTransactions(userId);
  }

  /** Acredita puntos por compra. basePoints = puntos base (ej. S/ gastados); aplica multiplicador por tier. */
  async earn(userId: string, basePoints: number, opts: { tier?: string; orderId?: string } = {}): Promise<LoyaltyAccount> {
    if (basePoints <= 0) throw new BadRequestException('basePoints must be positive');
    const multiplier = this.multiplierFor(opts.tier);
    const points = Math.round(basePoints * multiplier);
    return this.repo.applyEarn(userId, points, {
      orderId: opts.orderId,
      tier: opts.tier,
      description: `Compra${opts.orderId ? ` ${opts.orderId}` : ''} (${multiplier}x)`,
    });
  }

  /** Canjea puntos por descuento. Valida saldo suficiente. */
  async redeem(userId: string, points: number, opts: { orderId?: string } = {}): Promise<LoyaltyAccount> {
    if (!Number.isInteger(points) || points <= 0) throw new BadRequestException('points must be a positive integer');
    const account = await this.repo.ensureAccount(userId);
    if (account.balance < points) throw new BadRequestException('Insufficient Huella points');
    return this.repo.applyRedeem(userId, points, {
      orderId: opts.orderId,
      description: `Canje de ${points} puntos`,
    });
  }
}