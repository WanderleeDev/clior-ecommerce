export interface CartItem {
  id: string;
  cartId: string;
  productId: string;
  sku: string;
  name: string;
  unitPriceCents: number;
  imageUrl: string | null;
  qty: number;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  sku: string;
  name: string;
  unitPriceCents: number;
  qty: number;
  imageUrl: string | null;
}

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  userId: string;
  status: OrderStatus;
  totalCents: number;
  currency: string;
  addressSnapshot: Record<string, unknown> | null;
  paymentReference: string | null;
  idempotencyKey: string | null;
  createdAt: Date;
  items: OrderItem[];
}

export interface ProductSnapshot {
  productId: string;
  sku: string;
  name: string;
  priceCents: number;
  stock: number;
  imageUrl: string | null;
}