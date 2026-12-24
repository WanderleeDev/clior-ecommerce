import { Injectable, Logger } from '@nestjs/common';
import { PolarPort, type CheckoutResult, type PolarWebhookEvent } from 'src/modules/subscriptions/application/ports/out/polar.port';

@Injectable()
export class MockPolarAdapter extends PolarPort {
  readonly name = 'mock';
  private readonly logger = new Logger('MockPolarAdapter');

  async createCheckout(input: { productId: string; userId: string; email: string; successUrl: string }): Promise<CheckoutResult> {
    this.logger.log(`[mock] checkout for product ${input.productId}, user ${input.userId}`);
    return { checkoutId: `mock_chk_${Date.now()}`, url: `${input.successUrl}?checkout_id=mock` };
  }

  async createPortalSession(userId: string, _returnUrl?: string): Promise<{ portalUrl: string }> {
    this.logger.log(`[mock] portal session for user ${userId}`);
    return { portalUrl: `https://sandbox.polar.sh/portal/mock?external_customer_id=${userId}` };
  }

  async parseWebhook(_headers: unknown, body: unknown): Promise<PolarWebhookEvent | null> {
    if (!body || typeof body !== 'object') return null;
    const b = body as Record<string, any>;
    const data = b.data ?? {};
    if (!b.type || !data.id) return null;
    return {
      eventId: b.id ?? data.id,
      type: b.type,
      subscriptionId: data.id,
      customerId: data.customer_id ?? null,
      externalCustomerId: data.customer?.external_id ?? data.metadata?.userId ?? null,
      productId: data.product_id ?? null,
      status: data.status ?? 'active',
      currentPeriodEnd: data.current_period_end ? new Date(data.current_period_end) : null,
      canceledAt: data.canceled_at ? new Date(data.canceled_at) : null,
      raw: body,
    };
  }
}