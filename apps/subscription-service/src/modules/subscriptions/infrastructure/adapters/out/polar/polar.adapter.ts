import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PolarPort, type CheckoutResult, type PolarWebhookEvent } from 'src/modules/subscriptions/application/ports/out/polar.port';

@Injectable()
export class PolarAdapter extends PolarPort {
  readonly name = 'polar';
  private readonly logger = new Logger('PolarAdapter');
  private readonly token: string;
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    super();
    this.token = config.getOrThrow<string>('POLAR_ACCESS_TOKEN');
    const server = config.get<string>('POLAR_SERVER', 'sandbox');
    this.baseUrl = server === 'production' ? 'https://api.polar.sh' : 'https://sandbox-api.polar.sh';
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Polar API ${res.status}: ${text}`);
    }
    return res.json() as Promise<T>;
  }

  async createCheckout(input: { productId: string; userId: string; email: string; successUrl: string }): Promise<CheckoutResult> {
    const data = await this.request<{ id: string; url: string }>('/v1/checkouts/', {
      method: 'POST',
      body: JSON.stringify({
        products: [input.productId],
        external_customer_id: input.userId,
        customer_email: input.email,
        success_url: input.successUrl,
        metadata: { userId: input.userId },
      }),
    });
    return { checkoutId: data.id, url: data.url };
  }

  async createPortalSession(userId: string, returnUrl?: string): Promise<{ portalUrl: string }> {
    const data = await this.request<{ customer_portal_url: string }>('/v1/customer-sessions/', {
      method: 'POST',
      body: JSON.stringify({
        external_customer_id: userId,
        ...(returnUrl ? { return_url: returnUrl } : {}),
      }),
    });
    return { portalUrl: data.customer_portal_url };
  }

  async parseWebhook(_headers: unknown, body: unknown): Promise<PolarWebhookEvent | null> {
    if (!body || typeof body !== 'object') return null;
    const b = body as Record<string, any>;
    const data = b.data ?? {};
    if (!b.type || !data.id) return null;
    const externalCustomerId =
      data.customer?.external_id ??
      data.metadata?.userId ??
      data.customer_metadata?.userId ??
      null;
    return {
      eventId: b.id ?? data.id,
      type: b.type,
      subscriptionId: data.id,
      customerId: data.customer_id ?? null,
      externalCustomerId,
      productId: data.product_id ?? null,
      status: data.status ?? 'active',
      currentPeriodEnd: data.current_period_end ? new Date(data.current_period_end) : null,
      canceledAt: data.canceled_at ? new Date(data.canceled_at) : null,
      raw: body,
    };
  }
}