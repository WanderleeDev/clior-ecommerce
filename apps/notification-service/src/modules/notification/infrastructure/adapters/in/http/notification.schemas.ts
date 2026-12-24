import { z } from 'zod';

export const sendEmailSchema = z.object({
  to: z.string().email(),
  templateId: z.string().min(1),
  variables: z.record(z.string(), z.string()).default({}),
  subject: z.string().optional(),
});
export type SendEmailDto = z.infer<typeof sendEmailSchema>;