import { Injectable, Logger } from '@nestjs/common';
import { EmailSenderPort } from 'src/modules/notification/application/ports/out/email-sender.port';
import type { EmailMessage } from 'src/modules/notification/domain/models/email-message';

@Injectable()
export class LogEmailAdapter extends EmailSenderPort {
  private readonly logger = new Logger('LogEmailAdapter');

  async send(message: EmailMessage): Promise<void> {
    this.logger.log(`[email] to=${message.to} template=${message.templateId} vars=${JSON.stringify(message.variables)}`);
  }
}