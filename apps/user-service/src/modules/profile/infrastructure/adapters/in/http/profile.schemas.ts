import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  petType: z.enum(['dog', 'cat', 'small_pet']).nullable().optional(),
});
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const createAddressSchema = z.object({
  label: z.string().max(50).optional().nullable(),
  line1: z.string().min(1).max(200),
  line2: z.string().max(200).optional().nullable(),
  city: z.string().min(1).max(100),
  province: z.string().min(1).max(100),
  postalCode: z.string().min(1).max(20),
  isDefault: z.boolean().optional(),
});
export type CreateAddressDto = z.infer<typeof createAddressSchema>;

export const updateAddressSchema = createAddressSchema.partial();
export type UpdateAddressDto = z.infer<typeof updateAddressSchema>;

export const internalProfileSchema = z.object({
  userId: z.string().uuid(),
  name: z.string().min(1).max(100),
});
export type InternalProfileDto = z.infer<typeof internalProfileSchema>;