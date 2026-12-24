import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CartRepositoryPort, OrderRepositoryPort, CatalogProviderPort } from '../ports/out/shop.ports';
import type { Order, OrderItem } from '../../domain/models/shop';

@Injectable()
export class OrderService {
  constructor(
    private readonly carts: CartRepositoryPort,
    private readonly orders: OrderRepositoryPort,
    private readonly catalog: CatalogProviderPort,
  ) {}

  async checkout(userId: string, addressSnapshot: Record<string, unknown> | null, idempotencyKey?: string): Promise<Order> {
    if (idempotencyKey) {
      const existing = await this.orders.findByIdempotencyKey(idempotencyKey);
      if (existing) return existing;
    }

    const cart = await this.carts.getOrCreateCart(userId);
    if (!cart.items.length) throw new BadRequestException('Cart is empty');

    // Best-effort price re-validation against catalog; fall back to cart snapshot.
    const items: Array<Omit<OrderItem, 'id' | 'orderId'>> = [];
    for (const ci of cart.items) {
      let name = ci.name;
      let price = ci.unitPriceCents;
      let imageUrl = ci.imageUrl;
      try {
        const p = await this.catalog.getProduct(ci.productId);
        if (p) { name = p.name; price = p.priceCents; imageUrl = p.imageUrl ?? imageUrl; }
      } catch { /* use snapshot */ }
      items.push({
        productId: ci.productId, sku: ci.sku, name,
        unitPriceCents: price, qty: ci.qty, imageUrl,
      });
    }

    const totalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);

    const order = await this.orders.createOrder({
      userId, totalCents, addressSnapshot, idempotencyKey: idempotencyKey ?? null, items,
    });

    await this.carts.clearCart(cart.id);
    return order;
  }

  listMine(userId: string): Promise<Order[]> {
    return this.orders.listByUser(userId);
  }

  async getMine(userId: string, orderId: string): Promise<Order> {
    const order = await this.orders.findById(orderId);
    if (!order || order.userId !== userId) throw new NotFoundException('Order not found');
    return order;
  }

  async verifyPurchase(userId: string, productId: string): Promise<{ purchased: boolean; orderId: string | null }> {
    const orderId = await this.orders.findPurchasedOrderId(userId, productId);
    return { purchased: orderId !== null, orderId };
  }
}