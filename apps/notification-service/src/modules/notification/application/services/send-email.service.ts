import { Injectable } from '@nestjs/common';
import { EmailSenderPort } from '../ports/out/email-sender.port';
import type { EmailMessage } from 'src/modules/notification/domain/models/email-message';

@Injectable()
export class SendEmailService {
  constructor(private readonly sender: EmailSenderPort) {}
  async send(message: EmailMessage): Promise<void> {
    await this.sender.send(message);
  }
}