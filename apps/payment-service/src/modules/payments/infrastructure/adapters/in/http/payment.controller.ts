import { Body, Controller, Get, HttpCode, Param, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '@nestjs/authentication';
import { PaymentService } from 'src/modules/payments/application/services/payment.service';
import { PaymentProviderPort } from 'src/modules/payments/application/ports/out/payment-provider.port';
import { createIntentSchema, webhookSchema, type CreateIntentDto, type WebhookDto } from './payment.schemas';

@ApiTags('payments')
@Controller('payments')
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly provider: PaymentProviderPort,
  ) {}

  @Post('intents')
  @HttpCode(201)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create payment intent for an order' })
  async createIntent(@CurrentUser() user: { id: string }, @Body({ schema: createIntentSchema }) body: CreateIntentDto) {
    return this.paymentService.createIntent(body.orderId, body.amountCents, body.idempotencyKey, {
      tokenId: body.tokenId,
      email: body.email,
    });
  }

  @Post('webhook')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Provider webhook (idempotent)' })
  async webhook(@Req() req: Request, @Body({ schema: webhookSchema }) body: WebhookDto) {
    const event = await this.provider.parseWebhook(req.headers, body);
    if (!event) return { received: true };
    return this.paymentService.handleWebhook(event);
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment status' })
  async getById(@Param('id') id: string) {
    return this.paymentService.getById(id);
  }
}