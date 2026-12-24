import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  PaymentProviderPort,
  type PaymentIntentResult,
  type WebhookEvent,
} from 'src/modules/payments/application/ports/out/payment-provider.port';

export interface CulqiChargeOptions {
  tokenId?: string;
  email?: string;
}

interface CulqiChargeResponse {
  id?: string;
  paid?: boolean;
  outcome?: { type?: string };
  reference_code?: string;
  user_message?: string;
  message?: string;
}

@Injectable()
export class CulqiAdapter extends PaymentProviderPort {
  readonly name = 'culqi';
  private readonly logger = new Logger('CulqiAdapter');
  private readonly secretKey: string;
  private readonly webhookSecret: string;
  private readonly baseUrl = 'https://api.culqi.com/v2';

  constructor(private readonly config: ConfigService) {
    super();
    this.secretKey = config.getOrThrow<string>('CULQI_SECRET_KEY');
    this.webhookSecret = config.get<string>('CULQI_WEBHOOK_SECRET', '');
  }

  async createIntent(
    orderId: string,
    amountCents: number,
    idempotencyKey: string,
    options?: CulqiChargeOptions,
  ): Promise<PaymentIntentResult> {
    if (!options?.tokenId || !options?.email) {
      throw new Error('Culqi charge requires tokenId (from Culqi.js) and customer email');
    }

    const res = await fetch(`${this.baseUrl}/charges`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountCents,
        currency_code: 'PEN',
        email: options.email,
        source_id: options.tokenId,
        description: `Pedido ${orderId}`,
        metadata: { orderId, idempotencyKey },
      }),
    });

    const data = (await res.json()) as CulqiChargeResponse;
    if (!res.ok || !data.id) {
      const msg = data.user_message ?? data.message ?? 'Culqi charge failed';
      this.logger.error(`Culqi charge error: ${msg}`);
      throw new Error(msg);
    }

    const status: PaymentIntentResult['status'] = data.paid ? 'captured' : 'pending';
    return {
      reference: data.id,
      clientSecret: data.reference_code,
      status,
    };
  }

  /**
   * Valida la firma del webhook de Culqi.
   * Culqi firma el body crudo con HMAC-SHA256 usando el webhook secret.
   * Header esperado: `x-culqi-signature` (hex).
   */
  verifySignature(rawBody: string, signature: string | undefined): boolean {
    if (!this.webhookSecret || !signature) return false;
    const expected = createHmac('sha256', this.webhookSecret).update(rawBody).digest('hex');
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
    } catch {
      return false;
    }
  }

  async parseWebhook(headers: unknown, body: unknown): Promise<WebhookEvent | null> {
    const h = (headers ?? {}) as Record<string, string | string[] | undefined>;
    const signature = Array.isArray(h['x-culqi-signature']) ? h['x-culqi-signature'][0] : h['x-culqi-signature'];

    // Nota: para validar la firma se necesita el body crudo (raw). En este adapter
    // recibimos el body ya parseado; la validación criptográfica completa se hace
    // en el controller con rawBody. Aquí mapeamos el evento ya validado.
    if (!body || typeof body !== 'object') return null;
    const b = body as Record<string, any>;
    const eventType: string = b.type ?? b.event_type ?? '';
    const data = b.data ?? b;
    const reference: string = data?.id ?? data?.charge_id ?? '';
    const eventId: string = b.id ?? b.event_id ?? reference;

    if (!reference) return null;

    let status: WebhookEvent['status'] = 'captured';
    if (eventType.includes('failed') || data?.outcome?.type === 'declined') status = 'failed';
    if (eventType.includes('refunded')) status = 'refunded';

    return { eventId, reference, status, raw: body };
  }
}
