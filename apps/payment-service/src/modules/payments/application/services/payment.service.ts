import { Injectable, Logger } from '@nestjs/common';
import { PaymentRepositoryPort } from '../ports/out/payment-repository.port';
import { PaymentProviderPort, type ChargeOptions, type WebhookEvent } from '../ports/out/payment-provider.port';
import type { Payment, PaymentStatusCode } from '../../domain/models/payment';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger('PaymentService');

  constructor(
    private readonly repo: PaymentRepositoryPort,
    private readonly provider: PaymentProviderPort,
  ) {}

  async createIntent(orderId: string, amountCents: number, idempotencyKey: string, options?: ChargeOptions): Promise<Payment> {
    const existing = await this.repo.findByIdempotencyKey(idempotencyKey);
    if (existing) return existing;

    const intent = await this.provider.createIntent(orderId, amountCents, idempotencyKey, options);
    return this.repo.create({
      orderId,
      provider: this.provider.name,
      statusCode: intent.status === 'captured' ? 'captured' : 'pending',
      reference: intent.reference,
      amountCents,
      idempotencyKey,
    });
  }

  async handleWebhook(event: WebhookEvent): Promise<{ received: true; duplicate?: boolean }> {
    const existing = await this.repo.findByIdempotencyKey(event.eventId);
    if (existing) {
      this.logger.log(`Duplicate webhook event ${event.eventId}, ignoring`);
      return { received: true, duplicate: true };
    }

    // find payment by reference
    const payment = await this.repo.findByIdempotencyKey(event.reference);
    if (!payment) {
      this.logger.warn(`Webhook for unknown reference ${event.reference}`);
      return { received: true };
    }

    const statusMap: Record<string, PaymentStatusCode> = {
      captured: 'captured',
      failed: 'failed',
      refunded: 'refunded',
    };
    const newStatus = statusMap[event.status];
    if (newStatus && payment.statusCode === newStatus) {
      this.logger.log(`Payment ${payment.id} already ${newStatus}, idempotent webhook`);
      return { received: true, duplicate: true };
    }
    if (newStatus) {
      await this.repo.updateStatus(payment.id, newStatus, event.reference);
    }
    return { received: true };
  }

  async getById(id: string): Promise<Payment | null> {
    return this.repo.findById(id);
  }
}