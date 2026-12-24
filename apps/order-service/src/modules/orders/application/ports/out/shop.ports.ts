import type { Cart, CartItem, Order, ProductSnapshot } from '../../../domain/models/shop';

export abstract class CartRepositoryPort {
  abstract getOrCreateCart(userId: string): Promise<Cart>;
  abstract findItem(cartId: string, productId: string): Promise<CartItem | null>;
  abstract addItem(data: Omit<CartItem, 'id'>): Promise<CartItem>;
  abstract updateItemQty(itemId: string, qty: number): Promise<CartItem | null>;
  abstract removeItem(itemId: string): Promise<void>;
  abstract clearCart(cartId: string): Promise<void>;
}

export abstract class OrderRepositoryPort {
  abstract findByIdempotencyKey(key: string): Promise<Order | null>;
  abstract createOrder(input: {
    userId: string;
    totalCents: number;
    addressSnapshot: Record<string, unknown> | null;
    idempotencyKey?: string | null;
    items: Omit<Order['items'][number], 'id' | 'orderId'>[];
  }): Promise<Order>;
  abstract listByUser(userId: string): Promise<Order[]>;
  abstract findById(id: string): Promise<Order | null>;
  abstract findPurchasedOrderId(userId: string, productId: string): Promise<string | null>;
}

export abstract class CatalogProviderPort {
  abstract getProduct(productId: string): Promise<ProductSnapshot | null>;
}