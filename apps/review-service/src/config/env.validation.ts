import { z } from 'zod';
export const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(3011),
  NODE_ENV: z.string().default('development'),
  APP_URL: z.string().url().default('http://localhost:4200'),
  ORDER_SERVICE_URL: z.string().url().default('http://localhost:3010'),
  CATALOG_SERVICE_URL: z.string().url().default('http://localhost:3009'),
  USER_SERVICE_URL: z.string().url().default('http://localhost:3002'),
  REVIEW_MOCK: z.string().optional(),
});
export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}