import { z } from 'zod';

export const checkoutSchema = z.object({
  tierId: z.string().min(1),
  email: z.string().email(),
  successUrl: z.string().url().optional(),
});
export type CheckoutDto = z.infer<typeof checkoutSchema>;

export const webhookSchema = z.object({
  type: z.string().min(1),
  data: z.record(z.string(), z.any()),
  id: z.string().optional(),
});
export type WebhookDto = z.infer<typeof webhookSchema>;