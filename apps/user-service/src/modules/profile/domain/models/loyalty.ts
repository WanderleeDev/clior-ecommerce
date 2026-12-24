export type LoyaltyTransactionType = 'earn' | 'redeem' | 'expire' | 'adjust';

export interface LoyaltyAccount {
  userId: string;
  balance: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  type: LoyaltyTransactionType;
  points: number;
  orderId: string | null;
  tier: string | null;
  description: string | null;
  createdAt: Date;
}

/** Multiplicadores de puntos Huella por tier de suscripción. Default 1. */
export const TIER_MULTIPLIERS: Record<string, number> = {
  huella: 1.5,
  compañero: 2,
  companero: 2,
  manada: 3,
};