import { z } from 'zod';

export const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(100).optional(),
});
export type SignUpDto = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});
export type SignInDto = z.infer<typeof signInSchema>;

export const refreshSchema = z.object({ refreshToken: z.string() });
export type RefreshDto = z.infer<typeof refreshSchema>;

export const revokeSchema = z.object({ refreshToken: z.string() });
export type RevokeDto = z.infer<typeof revokeSchema>;