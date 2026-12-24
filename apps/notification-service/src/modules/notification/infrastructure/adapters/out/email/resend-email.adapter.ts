import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { EmailSenderPort } from 'src/modules/notification/application/ports/out/email-sender.port';
import type { EmailMessage } from 'src/modules/notification/domain/models/email-message';

@Injectable()
export class ResendEmailAdapter extends EmailSenderPort {
  private readonly resend: Resend;
  private readonly from: string;

  constructor(config: ConfigService) {
    super();
    const apiKey = config.getOrThrow<string>('RESEND_API_KEY');
    this.resend = new Resend(apiKey);
    this.from = config.getOrThrow<string>('MAIL_FROM');
  }

  async send(message: EmailMessage): Promise<void> {
    const { error } = await this.resend.emails.send({
      from: this.from,
      to: message.to,
      ...(message.subject ? { subject: message.subject } : {}),
      template: { id: message.templateId, variables: message.variables },
    });
    if (error) throw new Error(`Email delivery failed: ${error.message}`);
  }
}