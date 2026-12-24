import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { SubscriptionRepositoryPort } from '../ports/out/subscription-repository.port';
import { PolarPort, type PolarWebhookEvent } from '../ports/out/polar.port';
import type { SubscriptionTier, UserSubscription } from '../../domain/models/subscription';

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger('SubscriptionService');

  constructor(
    private readonly repo: SubscriptionRepositoryPort,
    private readonly polar: PolarPort,
  ) {}

  listTiers(): Promise<SubscriptionTier[]> {
    return this.repo.listTiers();
  }

  async getMySubscription(userId: string): Promise<UserSubscription | null> {
    return this.repo.findSubscriptionByUser(userId);
  }

  async createCheckout(userId: string, email: string, tierId: string, successUrl: string) {
    const tier = await this.repo.findTierById(tierId);
    if (!tier) throw new NotFoundException('Tier not found');
    if (!tier.polarProductId) throw new Error('Tier has no Polar product configured');

    const checkout = await this.polar.createCheckout({
      productId: tier.polarProductId,
      userId,
      email,
      successUrl,
    });
    return { checkoutUrl: checkout.url, checkoutId: checkout.checkoutId };
  }

  async createPortalLink(userId: string, returnUrl?: string): Promise<{ portalUrl: string }> {
    // Ensure the user has a subscription/customer relationship; Polar portal handles the rest.
    const sub = await this.repo.findSubscriptionByUser(userId);
    if (!sub) throw new NotFoundException('No subscription found for this user');
    return this.polar.createPortalSession(userId, returnUrl);
  }

  async handleWebhook(event: PolarWebhookEvent): Promise<{ received: true }> {
    const tier = event.productId ? await this.repo.findTierByPolarProductId(event.productId) : null;
    if (!tier) {
      this.logger.warn(`Webhook ${event.type} for unknown product ${event.productId}; skipping persistence`);
      return { received: true };
    }
    const status = this.mapStatus(event.type, event.status);
    const userId = event.externalCustomerId ?? event.customerId ?? event.subscriptionId;
    await this.repo.upsertByPolarId({
      polarSubscriptionId: event.subscriptionId,
      userId,
      tierId: tier.id,
      status,
      currentPeriodEnd: event.currentPeriodEnd,
      canceledAt: event.canceledAt,
    });
    this.logger.log(`Webhook ${event.type} -> ${status} for ${event.subscriptionId}`);
    return { received: true };
  }

  private mapStatus(type: string, polarStatus: string): UserSubscription['status'] {
    if (type.includes('active')) return 'active';
    if (type.includes('canceled') || type.includes('revoked')) return 'canceled';
    if (type.includes('past_due')) return 'past_due';
    if (type.includes('paused')) return 'paused';
    return (polarStatus as UserSubscription['status']) ?? 'unstarted';
  }
}