import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SendEmailService } from 'src/modules/notification/application/services/send-email.service';
import { sendEmailSchema, type SendEmailDto } from './notification.schemas';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationController {
  constructor(private readonly sendEmailService: SendEmailService) {}

  @Post('email')
  @HttpCode(202)
  @ApiOperation({ summary: 'Send an email (internal)' })
  @ApiResponse({ status: 202, description: 'Accepted' })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  async send(@Body({ schema: sendEmailSchema }) body: SendEmailDto) {
    await this.sendEmailService.send(body);
    return { accepted: true };
  }
}