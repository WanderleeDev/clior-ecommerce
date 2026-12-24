import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CartRepositoryPort, CatalogProviderPort } from '../ports/out/shop.ports';
import type { Cart } from '../../domain/models/shop';

@Injectable()
export class CartService {
  constructor(
    private readonly carts: CartRepositoryPort,
    private readonly catalog: CatalogProviderPort,
  ) {}

  getCart(userId: string): Promise<Cart> {
    return this.carts.getOrCreateCart(userId);
  }

  async addItem(userId: string, productId: string, qty: number): Promise<Cart> {
    if (!productId || !Number.isInteger(qty) || qty <= 0) throw new BadRequestException('productId and positive qty required');
    const cart = await this.carts.getOrCreateCart(userId);
    const product = await this.catalog.getProduct(productId);
    if (!product) throw new NotFoundException('Product not found');

    const existing = await this.carts.findItem(cart.id, productId);
    if (existing) {
      await this.carts.updateItemQty(existing.id, existing.qty + qty);
    } else {
      await this.carts.addItem({
        cartId: cart.id,
        productId: product.productId,
        sku: product.sku,
        name: product.name,
        unitPriceCents: product.priceCents,
        imageUrl: product.imageUrl,
        qty,
      });
    }
    return this.carts.getOrCreateCart(userId);
  }

  async updateQty(userId: string, itemId: string, qty: number): Promise<Cart> {
    const cart = await this.carts.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Cart item not found');
    if (qty <= 0) await this.carts.removeItem(itemId);
    else await this.carts.updateItemQty(itemId, qty);
    return this.carts.getOrCreateCart(userId);
  }

  async removeItem(userId: string, itemId: string): Promise<Cart> {
    const cart = await this.carts.getOrCreateCart(userId);
    if (!cart.items.find((i) => i.id === itemId)) throw new NotFoundException('Cart item not found');
    await this.carts.removeItem(itemId);
    return this.carts.getOrCreateCart(userId);
  }

  async clear(userId: string): Promise<void> {
    const cart = await this.carts.getOrCreateCart(userId);
    await this.carts.clearCart(cart.id);
  }
}