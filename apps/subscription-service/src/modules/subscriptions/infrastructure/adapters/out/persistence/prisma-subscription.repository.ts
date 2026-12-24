import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { SubscriptionRepositoryPort } from 'src/modules/subscriptions/application/ports/out/subscription-repository.port';
import type { SubscriptionTier, UserSubscription, SubscriptionStatus } from 'src/modules/subscriptions/domain/models/subscription';

interface TierRow {
  id: string; polarProductId: string | null; name: string; priceCents: number;
  interval: string; description: string | null; benefits: unknown; createdAt: Date;
}
interface SubRow {
  id: string; userId: string; polarSubscriptionId: string | null; tierId: string;
  status: string; currentPeriodEnd: Date | null; canceledAt: Date | null; createdAt: Date; updatedAt: Date;
}

@Injectable()
export class PrismaSubscriptionRepository extends SubscriptionRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toTier(r: TierRow): SubscriptionTier {
    return { id: r.id, polarProductId: r.polarProductId, name: r.name, priceCents: r.priceCents, interval: r.interval, description: r.description, benefits: (r.benefits as Record<string, unknown>) ?? null, createdAt: r.createdAt };
  }
  private toSub(r: SubRow): UserSubscription {
    return { id: r.id, userId: r.userId, polarSubscriptionId: r.polarSubscriptionId, tierId: r.tierId, status: r.status as SubscriptionStatus, currentPeriodEnd: r.currentPeriodEnd, canceledAt: r.canceledAt, createdAt: r.createdAt, updatedAt: r.updatedAt };
  }

  async listTiers(): Promise<SubscriptionTier[]> {
    const rows = await this.prisma.subscriptionTier.findMany({ orderBy: { priceCents: 'asc' } });
    return rows.map((r) => this.toTier(r as TierRow));
  }
  async findTierById(id: string): Promise<SubscriptionTier | null> {
    const r = await this.prisma.subscriptionTier.findUnique({ where: { id } });
    return r ? this.toTier(r as TierRow) : null;
  }
  async findTierByPolarProductId(polarProductId: string): Promise<SubscriptionTier | null> {
    const r = await this.prisma.subscriptionTier.findUnique({ where: { polarProductId } });
    return r ? this.toTier(r as TierRow) : null;
  }
  async findSubscriptionByUser(userId: string): Promise<UserSubscription | null> {
    const r = await this.prisma.userSubscription.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return r ? this.toSub(r as SubRow) : null;
  }
  async findSubscriptionByPolarId(polarSubscriptionId: string): Promise<UserSubscription | null> {
    const r = await this.prisma.userSubscription.findUnique({ where: { polarSubscriptionId } });
    return r ? this.toSub(r as SubRow) : null;
  }
  async createSubscription(input: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserSubscription> {
    const r = await this.prisma.userSubscription.create({ data: input as any });
    return this.toSub(r as SubRow);
  }
  async upsertByPolarId(input: {
    polarSubscriptionId: string; userId: string; tierId: string; status: SubscriptionStatus;
    currentPeriodEnd?: Date | null; canceledAt?: Date | null;
  }): Promise<UserSubscription> {
    const existing = await this.findSubscriptionByPolarId(input.polarSubscriptionId);
    if (existing) {
      const r = await this.prisma.userSubscription.update({
        where: { id: existing.id },
        data: { status: input.status, currentPeriodEnd: input.currentPeriodEnd ?? undefined, canceledAt: input.canceledAt ?? undefined },
      });
      return this.toSub(r as SubRow);
    }
    const r = await this.prisma.userSubscription.create({
      data: {
        userId: input.userId, polarSubscriptionId: input.polarSubscriptionId, tierId: input.tierId,
        status: input.status, currentPeriodEnd: input.currentPeriodEnd ?? null, canceledAt: input.canceledAt ?? null,
      },
    });
    return this.toSub(r as SubRow);
  }
}