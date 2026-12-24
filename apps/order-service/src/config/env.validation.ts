import { z } from 'zod';
export const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(3010),
  NODE_ENV: z.string().default('development'),
  CATALOG_SERVICE_URL: z.string().url().default('http://localhost:3009'),
  CATALOG_MOCK: z.coerce.boolean().default(false),
  APP_URL: z.string().url().default('http://localhost:4200'),
});
export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}