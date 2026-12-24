import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CartRepositoryPort, OrderRepositoryPort } from 'src/modules/orders/application/ports/out/shop.ports';
import type { Cart, CartItem, Order, OrderItem, OrderStatus } from 'src/modules/orders/domain/models/shop';

@Injectable()
export class PrismaShopRepository extends CartRepositoryPort implements OrderRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  // ---- Cart ----
  private mapCartItem(r: any): CartItem {
    return { id: r.id, cartId: r.cartId, productId: r.productId, sku: r.sku, name: r.name, unitPriceCents: r.unitPriceCents, imageUrl: r.imageUrl, qty: r.qty };
  }
  private mapCart(r: any): Cart {
    return { id: r.id, userId: r.userId, items: (r.items ?? []).map((i: any) => this.mapCartItem(i)) };
  }

  async getOrCreateCart(userId: string): Promise<Cart> {
    let cart = await this.prisma.cart.findUnique({ where: { userId }, include: { items: true } });
    if (!cart) cart = await this.prisma.cart.create({ data: { userId }, include: { items: true } });
    return this.mapCart(cart);
  }

  async findItem(cartId: string, productId: string): Promise<CartItem | null> {
    const r = await this.prisma.cartItem.findUnique({ where: { cartId_productId: { cartId, productId } } });
    return r ? this.mapCartItem(r) : null;
  }

  async addItem(data: Omit<CartItem, 'id'>): Promise<CartItem> {
    const r = await this.prisma.cartItem.create({ data });
    return this.mapCartItem(r);
  }

  async updateItemQty(itemId: string, qty: number): Promise<CartItem | null> {
    try {
      const r = await this.prisma.cartItem.update({ where: { id: itemId }, data: { qty } });
      return this.mapCartItem(r);
    } catch { return null; }
  }

  async removeItem(itemId: string): Promise<void> {
    try { await this.prisma.cartItem.delete({ where: { id: itemId } }); } catch { /* ignore */ }
  }

  async clearCart(cartId: string): Promise<void> {
    await this.prisma.cartItem.deleteMany({ where: { cartId } });
  }

  // ---- Orders ----
  private mapOrderItem(r: any): OrderItem {
    return { id: r.id, orderId: r.orderId, productId: r.productId, sku: r.sku, name: r.name, unitPriceCents: r.unitPriceCents, qty: r.qty, imageUrl: r.imageUrl };
  }
  private mapOrder(r: any): Order {
    return {
      id: r.id, userId: r.userId, status: r.status as OrderStatus, totalCents: r.totalCents,
      currency: r.currency, addressSnapshot: r.addressSnapshot as Record<string, unknown> | null,
      paymentReference: r.paymentReference, idempotencyKey: r.idempotencyKey,
      createdAt: r.createdAt, items: (r.items ?? []).map((i: any) => this.mapOrderItem(i)),
    };
  }

  async findByIdempotencyKey(key: string): Promise<Order | null> {
    const r = await this.prisma.order.findUnique({ where: { idempotencyKey: key }, include: { items: true } });
    return r ? this.mapOrder(r) : null;
  }

  async createOrder(input: {
    userId: string; totalCents: number; addressSnapshot: Record<string, unknown> | null;
    idempotencyKey?: string | null;
    items: Omit<OrderItem, 'id' | 'orderId'>[];
  }): Promise<Order> {
    const r = await this.prisma.order.create({
      data: {
        userId: input.userId,
        status: 'pending',
        totalCents: input.totalCents,
        addressSnapshot: (input.addressSnapshot ?? undefined) as any,
        idempotencyKey: input.idempotencyKey ?? null,
        items: {
          create: input.items.map((i) => ({
            productId: i.productId, sku: i.sku, name: i.name,
            unitPriceCents: i.unitPriceCents, qty: i.qty, imageUrl: i.imageUrl ?? null,
          })),
        },
      },
      include: { items: true },
    });
    return this.mapOrder(r);
  }

  async listByUser(userId: string): Promise<Order[]> {
    const rows = await this.prisma.order.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, include: { items: true } });
    return rows.map((r) => this.mapOrder(r));
  }

  async findById(id: string): Promise<Order | null> {
    const r = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    return r ? this.mapOrder(r) : null;
  }

  async findPurchasedOrderId(userId: string, productId: string): Promise<string | null> {
    const order = await this.prisma.order.findFirst({
      where: {
        userId,
        status: { in: ['paid', 'shipped', 'completed'] },
        items: { some: { productId } },
      },
      select: { id: true },
      orderBy: { createdAt: 'desc' },
    });
    return order?.id ?? null;
  }
}