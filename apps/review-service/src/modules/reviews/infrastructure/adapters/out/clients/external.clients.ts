import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OrderVerificationPort, ProductCatalogPort, IdentityPort,
  type PurchaseVerification, type ProductSnapshot,
} from '../../../../application/ports/out/external-clients.port';

// ---- Mocks (tests / offline dev) ----
@Injectable()
export class MockOrderVerificationClient extends OrderVerificationPort {
  async verifyPurchase(userId: string, productId: string): Promise<PurchaseVerification> {
    // Deterministic: productId containing "verified" simulates a bought product.
    if (productId.includes('verified')) return { purchased: true, orderId: 'order-verified-1' };
    return { purchased: false, orderId: null };
  }
}

@Injectable()
export class MockProductCatalogClient extends ProductCatalogPort {
  async getProductSnapshot(productId: string): Promise<ProductSnapshot | null> {
    return { name: `Producto ${productId}`, imageUrl: null };
  }
}

@Injectable()
export class MockIdentityClient extends IdentityPort {
  async getUserName(userId: string): Promise<string | null> {
    return `Usuario ${userId}`;
  }
}

// ---- HTTP adapters (real services) ----
@Injectable()
export class HttpOrderVerificationClient extends OrderVerificationPort {
  constructor(private readonly config: ConfigService) { super(); }
  async verifyPurchase(userId: string, productId: string): Promise<PurchaseVerification> {
    const base = this.config.getOrThrow<string>('ORDER_SERVICE_URL');
    const res = await fetch(`${base}/internal/orders/verify-purchase`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, productId }),
    });
    if (!res.ok) return { purchased: false, orderId: null };
    return res.json() as Promise<PurchaseVerification>;
  }
}

@Injectable()
export class HttpProductCatalogClient extends ProductCatalogPort {
  constructor(private readonly config: ConfigService) { super(); }
  async getProductSnapshot(productId: string): Promise<ProductSnapshot | null> {
    const base = this.config.getOrThrow<string>('CATALOG_SERVICE_URL');
    const res = await fetch(`${base}/products/${encodeURIComponent(productId)}`);
    if (!res.ok) return null;
    const p = await res.json() as { name?: string; thumbnailUrl?: string; imageUrl?: string };
    return { name: p.name ?? productId, imageUrl: p.thumbnailUrl ?? p.imageUrl ?? null };
  }
}

@Injectable()
export class HttpIdentityClient extends IdentityPort {
  constructor(private readonly config: ConfigService) { super(); }
  async getUserName(userId: string): Promise<string | null> {
    const base = this.config.getOrThrow<string>('USER_SERVICE_URL');
    const res = await fetch(`${base}/internal/profiles/${encodeURIComponent(userId)}`);
    if (!res.ok) return null;
    const data = await res.json() as { name?: string | null };
    return data.name ?? null;
  }
}
