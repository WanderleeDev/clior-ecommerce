import { z } from 'zod';
export const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(3005),
  NODE_ENV: z.string().default('development'),
  POLAR_ACCESS_TOKEN: z.string().optional(),
  POLAR_WEBHOOK_SECRET: z.string().optional(),
  POLAR_SERVER: z.enum(['sandbox', 'production']).default('sandbox'),
  APP_URL: z.string().url().default('http://localhost:4200'),
});
export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}