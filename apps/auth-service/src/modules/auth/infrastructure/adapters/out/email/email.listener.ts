import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import type { EmailVerificationLink, PasswordResetLink } from '@nestjs/authentication';
import { UserRepositoryPort } from 'src/modules/auth/application/ports/out/user-repository.port';

@Injectable()
export class EmailListener {
  private readonly logger = new Logger('EmailListener');
  private readonly notificationUrl: string;

  constructor(private readonly userRepository: UserRepositoryPort, config: ConfigService) {
    this.notificationUrl = config.get<string>('NOTIFICATION_SERVICE_URL', 'http://localhost:3003');
  }

  @OnEvent('email.verification.requested')
  async onVerify(link: EmailVerificationLink) {
    const user = await this.userRepository.findById(link.userId);
    const templateId = process.env.RESEND_VERIFICATION_TEMPLATE_ID;
    if (!templateId) { this.logger.warn('No verification template configured'); return; }
    try {
      await fetch(`${this.notificationUrl}/notifications/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: link.email,
          templateId,
          variables: {
            first_name: (user?.name ?? link.email).split(' ')[0],
            verification_link: link.url,
            expiration_time: '24 horas',
            support_email: process.env.SUPPORT_EMAIL ?? 'soporte@clior.dev',
            website_url: process.env.APP_URL ?? 'http://localhost:4200',
          },
        }),
      });
    } catch (e) {
      this.logger.error('Failed to send verification email', e);
    }
  }

  @OnEvent('password.reset.requested')
  async onReset(link: PasswordResetLink) {
    const user = await this.userRepository.findById(link.userId);
    const templateId = process.env.RESEND_PASSWORD_RESET_TEMPLATE_ID;
    if (!templateId) { this.logger.warn('No password reset template configured'); return; }
    try {
      await fetch(`${this.notificationUrl}/notifications/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: link.email,
          templateId,
          subject: 'Restablece tu contraseña',
          variables: {
            first_name: (user?.name ?? link.email).split(' ')[0],
            reset_link: link.url,
            expiration_time: '1 hora',
            support_email: process.env.SUPPORT_EMAIL ?? 'soporte@clior.dev',
            website_url: process.env.APP_URL ?? 'http://localhost:4200',
          },
        }),
      });
    } catch (e) {
      this.logger.error('Failed to send password reset email', e);
    }
  }
}