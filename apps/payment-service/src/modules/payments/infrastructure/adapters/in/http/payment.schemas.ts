import { z } from 'zod';

export const createIntentSchema = z.object({
  orderId: z.string().min(1),
  amountCents: z.number().int().positive(),
  idempotencyKey: z.string().min(1),
  tokenId: z.string().optional(),
  email: z.string().email().optional(),
});
export type CreateIntentDto = z.infer<typeof createIntentSchema>;

export const webhookSchema = z.object({
  eventId: z.string().min(1),
  reference: z.string().min(1),
  status: z.enum(['captured', 'failed', 'refunded']).optional(),
});
export type WebhookDto = z.infer<typeof webhookSchema>;