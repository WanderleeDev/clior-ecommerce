import type { Payment, PaymentStatusCode } from '../../../domain/models/payment';

export abstract class PaymentRepositoryPort {
  abstract findById(id: string): Promise<Payment | null>;
  abstract findByIdempotencyKey(key: string): Promise<Payment | null>;
  abstract create(input: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Payment>;
  abstract updateStatus(id: string, status: PaymentStatusCode, reference?: string): Promise<Payment | null>;
}