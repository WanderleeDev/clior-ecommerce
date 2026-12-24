export type SubscriptionStatus =
  | 'unstarted' | 'incomplete' | 'trialing' | 'active'
  | 'past_due' | 'canceled' | 'unpaid' | 'paused' | 'revoked';

export interface SubscriptionTier {
  id: string;
  polarProductId: string | null;
  name: string;
  priceCents: number;
  interval: string;
  description: string | null;
  benefits: Record<string, unknown> | null;
  createdAt: Date;
}

export interface UserSubscription {
  id: string;
  userId: string;
  polarSubscriptionId: string | null;
  tierId: string;
  status: SubscriptionStatus;
  currentPeriodEnd: Date | null;
  canceledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}