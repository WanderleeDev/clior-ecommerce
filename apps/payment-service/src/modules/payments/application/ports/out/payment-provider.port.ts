export interface PaymentIntentResult {
  reference: string;
  clientSecret?: string;
  status: 'pending' | 'captured' | 'failed';
}

export interface WebhookEvent {
  eventId: string;
  reference: string;
  status: 'captured' | 'failed' | 'refunded';
  raw: unknown;
}

export interface ChargeOptions {
  tokenId?: string;
  email?: string;
}

export abstract class PaymentProviderPort {
  abstract readonly name: string;
  abstract createIntent(orderId: string, amountCents: number, idempotencyKey: string, options?: ChargeOptions): Promise<PaymentIntentResult>;
  abstract parseWebhook(headers: unknown, body: unknown): Promise<WebhookEvent | null>;
}