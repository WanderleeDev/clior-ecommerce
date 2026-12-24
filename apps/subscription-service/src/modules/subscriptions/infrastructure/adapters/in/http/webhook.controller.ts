import { Body, Controller, HttpCode, Post, Req, UnauthorizedException, Logger } from '@nestjs/common';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { Webhook } from 'standardwebhooks';
import { SubscriptionService } from 'src/modules/subscriptions/application/services/subscription.service';
import { PolarPort } from 'src/modules/subscriptions/application/ports/out/polar.port';
import { webhookSchema, type WebhookDto } from './subscription.schemas';

@ApiTags('webhooks')
@Controller('subscriptions/webhook')
export class WebhookController {
  private readonly logger = new Logger('WebhookController');
  private readonly secret: string | undefined;

  constructor(
    private readonly service: SubscriptionService,
    private readonly polar: PolarPort,
    private readonly config: ConfigService,
  ) {
    this.secret = this.config.get<string>('POLAR_WEBHOOK_SECRET');
  }

  @Post()
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Polar webhook (Standard Webhooks signature + idempotent)' })
  async webhook(@Req() req: Request, @Body({ schema: webhookSchema }) body: WebhookDto) {
    // Verify signature when a secret is configured (production / real Polar).
    // In local dev without secret, verification is skipped and the mock adapter parses.
    if (this.secret) {
      const raw = (req as Request & { rawBody?: Buffer }).rawBody;
      if (!raw) throw new UnauthorizedException('Missing raw body for signature verification');
      try {
        const wh = new Webhook(this.secret);
        // standardwebhooks expects the raw payload string/Buffer + headers object.
        await wh.verify(raw, req.headers as Record<string, string>);
      } catch (e) {
        this.logger.warn(`Invalid webhook signature: ${(e as Error).message}`);
        throw new UnauthorizedException('Invalid webhook signature');
      }
    }

    const event = await this.polar.parseWebhook(req.headers, body);
    if (!event) return { received: true };
    return this.service.handleWebhook(event);
  }
}
