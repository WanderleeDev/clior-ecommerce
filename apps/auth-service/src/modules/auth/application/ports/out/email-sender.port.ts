import type { EmailVerificationLink, PasswordResetLink } from '@nestjs/authentication';

export abstract class EmailSenderPort {
  abstract sendVerification(input: { email: string; name: string; url: string }): Promise<void>;
  abstract sendPasswordReset(input: { email: string; name: string; url: string }): Promise<void>;
}