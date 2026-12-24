import { z } from 'zod';

export const addItemSchema = z.object({
  productId: z.string().min(1),
  qty: z.number().int().positive().default(1),
});
export type AddItemDto = z.infer<typeof addItemSchema>;

export const updateQtySchema = z.object({
  qty: z.number().int().min(0),
});
export type UpdateQtyDto = z.infer<typeof updateQtySchema>;

export const checkoutSchema = z.object({
  addressSnapshot: z.record(z.string(), z.any()).nullable().optional(),
  idempotencyKey: z.string().max(120).optional(),
});
export type CheckoutDto = z.infer<typeof checkoutSchema>;