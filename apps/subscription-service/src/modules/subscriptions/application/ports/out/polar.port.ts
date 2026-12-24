export interface CheckoutResult {
  checkoutId: string;
  url: string;
}

export interface PortalSessionResult {
  portalUrl: string;
}

export interface PolarWebhookEvent {
  eventId: string;
  type: string;
  subscriptionId: string;
  customerId: string | null;
  externalCustomerId: string | null;
  productId: string | null;
  status: string;
  currentPeriodEnd: Date | null;
  canceledAt: Date | null;
  raw: unknown;
}

export abstract class PolarPort {
  abstract readonly name: string;
  abstract createCheckout(input: {
    productId: string;
    userId: string;
    email: string;
    successUrl: string;
  }): Promise<CheckoutResult>;
  abstract createPortalSession(userId: string, returnUrl?: string): Promise<PortalSessionResult>;
  abstract parseWebhook(headers: unknown, body: unknown): Promise<PolarWebhookEvent | null>;
}