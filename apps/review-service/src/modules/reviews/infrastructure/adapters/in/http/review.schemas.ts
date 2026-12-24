import { z } from 'zod';

export const createReviewSchema = z.object({
  productId: z.string().min(1),
  orderId: z.string().optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(120).optional().nullable(),
  comment: z.string().max(2000).optional().nullable(),
});

export type CreateReviewDto = z.infer<typeof createReviewSchema>;
