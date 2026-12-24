import { z } from 'zod';
export const environmentSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3003),
  RESEND_API_KEY: z.string().optional().transform((v) => (v && v.trim() ? v.trim() : undefined)),
  MAIL_FROM: z.string().min(1).default('Clio <onboarding@resend.dev>'),
  SUPPORT_EMAIL: z.string().min(1).default('soporte@clior.dev'),
  RESEND_VERIFICATION_TEMPLATE_ID: z.string().optional(),
  RESEND_PASSWORD_RESET_TEMPLATE_ID: z.string().optional(),
});
export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}