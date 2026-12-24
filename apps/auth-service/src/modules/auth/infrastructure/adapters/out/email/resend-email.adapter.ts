import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class ResendEmailAdapter {
  private readonly resend: Resend;
  private readonly from: string;
  private readonly appUrl: string;
  private readonly supportEmail: string;
  private readonly verificationTemplateId: string;
  private readonly passwordResetTemplateId: string;

  constructor(config: ConfigService) {
    const apiKey = config.getOrThrow<string>('RESEND_API_KEY');
    this.resend = new Resend(apiKey);
    this.from = config.getOrThrow<string>('MAIL_FROM');
    this.appUrl = config.getOrThrow<string>('APP_URL');
    this.supportEmail = config.get<string>('SUPPORT_EMAIL', 'soporte@clior.dev');
    this.verificationTemplateId = config.getOrThrow<string>('RESEND_VERIFICATION_TEMPLATE_ID');
    this.passwordResetTemplateId = config.getOrThrow<string>('RESEND_PASSWORD_RESET_TEMPLATE_ID');
  }

  private firstName(name: string): string {
    return (name || '').trim().split(/\s+/)[0] || 'cliente';
  }

  async sendVerification(input: { email: string; name: string; url: string }): Promise<void> {
    const { error } = await this.resend.emails.send({
      from: this.from,
      to: input.email,
      template: {
        id: this.verificationTemplateId,
        variables: {
          first_name: this.firstName(input.name),
          verification_link: input.url,
          expiration_time: '24 horas',
          support_email: this.supportEmail,
          website_url: this.appUrl,
        },
      },
    });
    if (error) throw new Error(`Email delivery failed: ${error.message}`);
  }

  async sendPasswordReset(input: { email: string; name: string; url: string }): Promise<void> {
    const { error } = await this.resend.emails.send({
      from: this.from,
      to: input.email,
      subject: 'Restablece tu contraseña',
      template: {
        id: this.passwordResetTemplateId,
        variables: {
          first_name: this.firstName(input.name),
          reset_link: input.url,
          expiration_time: '1 hora',
          support_email: this.supportEmail,
          website_url: this.appUrl,
        },
      },
    });
    if (error) throw new Error(`Email delivery failed: ${error.message}`);
  }
}