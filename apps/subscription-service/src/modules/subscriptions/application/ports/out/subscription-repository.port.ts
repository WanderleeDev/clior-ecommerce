import type { SubscriptionTier, UserSubscription, SubscriptionStatus } from '../../../domain/models/subscription';

export abstract class SubscriptionRepositoryPort {
  abstract listTiers(): Promise<SubscriptionTier[]>;
  abstract findTierById(id: string): Promise<SubscriptionTier | null>;
  abstract findTierByPolarProductId(polarProductId: string): Promise<SubscriptionTier | null>;
  abstract findSubscriptionByUser(userId: string): Promise<UserSubscription | null>;
  abstract findSubscriptionByPolarId(polarSubscriptionId: string): Promise<UserSubscription | null>;
  abstract createSubscription(input: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserSubscription>;
  abstract upsertByPolarId(input: {
    polarSubscriptionId: string;
    userId: string;
    tierId: string;
    status: SubscriptionStatus;
    currentPeriodEnd?: Date | null;
    canceledAt?: Date | null;
  }): Promise<UserSubscription>;
}