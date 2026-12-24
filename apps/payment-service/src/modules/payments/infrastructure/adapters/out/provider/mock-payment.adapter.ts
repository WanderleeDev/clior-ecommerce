import { Injectable } from '@nestjs/common';
import { PaymentProviderPort, type ChargeOptions, type PaymentIntentResult, type WebhookEvent } from 'src/modules/payments/application/ports/out/payment-provider.port';

@Injectable()
export class MockPaymentAdapter extends PaymentProviderPort {
  readonly name = 'mock';

  async createIntent(orderId: string, amountCents: number, idempotencyKey: string, _options?: ChargeOptions): Promise<PaymentIntentResult> {
    return {
      reference: `mock_ref_${idempotencyKey.slice(0, 8)}`,
      clientSecret: `mock_secret_${orderId}`,
      status: 'pending',
    };
  }

  async parseWebhook(_headers: unknown, body: unknown): Promise<WebhookEvent | null> {
    if (!body || typeof body !== 'object') return null;
    const b = body as Record<string, unknown>;
    if (typeof b.eventId !== 'string' || typeof b.reference !== 'string') return null;
    const status = (b.status as WebhookEvent['status']) ?? 'captured';
    return { eventId: b.eventId, reference: b.reference, status, raw: body };
  }
}