import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EmailSenderPort } from './application/ports/out/email-sender.port';
import { SendEmailService } from './application/services/send-email.service';
import { ResendEmailAdapter } from './infrastructure/adapters/out/email/resend-email.adapter';
import { LogEmailAdapter } from './infrastructure/adapters/out/email/log-email.adapter';
import { NotificationController } from './infrastructure/adapters/in/http/notification.controller';

@Module({
  imports: [ConfigModule],
  controllers: [NotificationController],
  providers: [
    {
      provide: EmailSenderPort,
      useFactory: (config: ConfigService) => {
        const key = config.get<string>('RESEND_API_KEY');
        const vTpl = config.get<string>('RESEND_VERIFICATION_TEMPLATE_ID');
        return key && vTpl ? new ResendEmailAdapter(config) : new LogEmailAdapter();
      },
      inject: [ConfigService],
    },
    SendEmailService,
  ],
  exports: [EmailSenderPort, SendEmailService],
})
export class NotificationModule {}