export type PaymentStatusCode = 'pending' | 'captured' | 'refunded' | 'failed';

export interface Payment {
  id: string;
  orderId: string;
  provider: string;
  statusCode: PaymentStatusCode;
  reference: string | null;
  amountCents: number;
  idempotencyKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}