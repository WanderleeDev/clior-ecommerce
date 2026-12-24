import { z } from 'zod';

export const environmentSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  AUTH_SERVICE_URL: z.string().url().default('http://localhost:3001'),
  USER_SERVICE_URL: z.string().url().default('http://localhost:3002'),
  NOTIFICATION_SERVICE_URL: z.string().url().default('http://localhost:3003'),
  PAYMENT_SERVICE_URL: z.string().url().default('http://localhost:3008'),
  SUBSCRIPTION_SERVICE_URL: z.string().url().default('http://localhost:3005'),
  CATALOG_SERVICE_URL: z.string().url().default('http://localhost:3009'),
  REVIEW_SERVICE_URL: z.string().url().default('http://localhost:3011'),
  ORDER_SERVICE_URL: z.string().url().default('http://localhost:3010'),
  APP_URL: z.string().url().default('http://localhost:4200'),
});

export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}