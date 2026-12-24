import { z } from 'zod';
export const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(3004),
  NODE_ENV: z.string().default('development'),
  PAYMENT_PROVIDER: z.enum(['mock', 'culqi', 'mercadopago']).default('mock'),
  CULQI_SECRET_KEY: z.string().optional(),
  CULQI_PUBLIC_KEY: z.string().optional(),
  CULQI_WEBHOOK_SECRET: z.string().optional(),
  APP_URL: z.string().url().default('http://localhost:4200'),
});
export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}