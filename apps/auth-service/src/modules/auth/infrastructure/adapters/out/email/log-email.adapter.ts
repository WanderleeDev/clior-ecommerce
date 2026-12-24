import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class LogEmailAdapter {
  private readonly logger = new Logger('LogEmailAdapter');

  async sendVerification(input: { email: string; name: string; url: string }): Promise<void> {
    this.logger.log(`[verify-email] to=${input.email} name=${input.name} url=${input.url}`);
  }

  async sendPasswordReset(input: { email: string; name: string; url: string }): Promise<void> {
    this.logger.log(`[password-reset] to=${input.email} name=${input.name} url=${input.url}`);
  }
}