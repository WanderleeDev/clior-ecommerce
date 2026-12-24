import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { PaymentRepositoryPort } from 'src/modules/payments/application/ports/out/payment-repository.port';
import type { Payment, PaymentStatusCode } from 'src/modules/payments/domain/models/payment';

interface PaymentRow {
  id: string;
  orderId: string;
  provider: string;
  reference: string | null;
  amountCents: number;
  idempotencyKey: string | null;
  createdAt: Date;
  updatedAt: Date;
  status?: { code: string } | null;
}

@Injectable()
export class PrismaPaymentRepository extends PaymentRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toDomain(row: PaymentRow): Payment {
    return {
      id: row.id, orderId: row.orderId, provider: row.provider,
      statusCode: (row.status?.code ?? 'pending') as PaymentStatusCode, reference: row.reference,
      amountCents: row.amountCents, idempotencyKey: row.idempotencyKey,
      createdAt: row.createdAt, updatedAt: row.updatedAt,
    };
  }

  async findById(id: string): Promise<Payment | null> {
    const row = await this.prisma.payment.findUnique({ where: { id }, include: { status: true } });
    return row ? this.toDomain(row) : null;
  }

  async findByIdempotencyKey(key: string): Promise<Payment | null> {
    const row = await this.prisma.payment.findFirst({ where: { OR: [{ idempotencyKey: key }, { reference: key }] }, include: { status: true } });
    return row ? this.toDomain(row) : null;
  }

  async create(input: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Payment> {
    const status = await this.prisma.paymentStatus.upsert({
      where: { code: input.statusCode },
      update: {},
      create: { code: input.statusCode, label: input.statusCode },
    });
    const row = await this.prisma.payment.create({
      data: {
        orderId: input.orderId, provider: input.provider, statusId: status.id,
        reference: input.reference, amountCents: input.amountCents, idempotencyKey: input.idempotencyKey,
      },
      include: { status: true },
    });
    return this.toDomain(row as PaymentRow);
  }

  async updateStatus(id: string, statusCode: PaymentStatusCode, reference?: string): Promise<Payment | null> {
    const status = await this.prisma.paymentStatus.upsert({
      where: { code: statusCode },
      update: {},
      create: { code: statusCode, label: statusCode },
    });
    try {
      const row = await this.prisma.payment.update({
        where: { id },
        data: { statusId: status.id, ...(reference ? { reference } : {}) },
        include: { status: true },
      });
      return this.toDomain(row);
    } catch { return null; }
  }
}