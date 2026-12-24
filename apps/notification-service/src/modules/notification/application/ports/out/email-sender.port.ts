import type { EmailMessage } from '../../../domain/models/email-message';

export abstract class EmailSenderPort {
  abstract send(message: EmailMessage): Promise<void>;
}