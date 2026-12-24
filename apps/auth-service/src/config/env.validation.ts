import { z } from 'zod';

export const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.coerce.number().int().positive().default(3600),
  PORT: z.coerce.number().int().positive().default(3001),
  APP_URL: z.string().url().default('http://localhost:4200'),
  USER_SERVICE_URL: z.string().url().default('http://localhost:3002'),
  NOTIFICATION_SERVICE_URL: z.string().url().default('http://localhost:3003'),
  RESEND_API_KEY: z.string().optional().transform((v) => (v && v.trim() ? v.trim() : undefined)),
  MAIL_FROM: z.string().min(1).default('Clio <onboarding@resend.dev>'),
  SUPPORT_EMAIL: z.string().min(1).default('soporte@clior.dev'),
  RESEND_VERIFICATION_TEMPLATE_ID: z.string().optional(),
  RESEND_PASSWORD_RESET_TEMPLATE_ID: z.string().optional(),
});

export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}