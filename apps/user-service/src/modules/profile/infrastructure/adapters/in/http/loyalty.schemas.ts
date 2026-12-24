import { z } from 'zod';

export const redeemSchema = z.object({
  points: z.number().int().positive(),
  orderId: z.string().optional(),
});
export type RedeemDto = z.infer<typeof redeemSchema>;

export const internalEarnSchema = z.object({
  userId: z.string().min(1),
  basePoints: z.number().int().positive(),
  tier: z.string().optional(),
  orderId: z.string().optional(),
});
export type InternalEarnDto = z.infer<typeof internalEarnSchema>;