import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CatalogProviderPort } from 'src/modules/orders/application/ports/out/shop.ports';
import type { ProductSnapshot } from 'src/modules/orders/domain/models/shop';

@Injectable()
export class MockCatalogClient extends CatalogProviderPort {
  async getProduct(productId: string): Promise<ProductSnapshot | null> {
    // Deterministic fake product for tests / offline dev.
    return {
      productId,
      sku: `mock-sku-${productId.slice(0, 8)}`,
      name: `Producto ${productId.slice(0, 6)}`,
      priceCents: 1000,
      stock: 100,
      imageUrl: null,
    };
  }
}

@Injectable()
export class HttpCatalogClient extends CatalogProviderPort {
  private readonly logger = new Logger('HttpCatalogClient');
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    super();
    this.baseUrl = config.getOrThrow<string>('CATALOG_SERVICE_URL');
  }

  async getProduct(productId: string): Promise<ProductSnapshot | null> {
    try {
      const res = await fetch(`${this.baseUrl}/products/${encodeURIComponent(productId)}`);
      if (!res.ok) return null;
      const p: any = await res.json();
      const front = Array.isArray(p.images) ? p.images.find((i: any) => i.slot === 'front') : null;
      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        priceCents: p.priceCents,
        stock: p.stock ?? 0,
        imageUrl: front?.url ?? p.imageUrl ?? null,
      };
    } catch (e) {
      this.logger.warn(`catalog lookup failed for ${productId}: ${(e as Error).message}`);
      return null;
    }
  }
}

export function catalogClientFactory(config: ConfigService): CatalogProviderPort {
  const mock = config.get<string>('CATALOG_MOCK') === 'true' || config.get<string>('NODE_ENV') === 'test';
  return mock ? new MockCatalogClient() : new HttpCatalogClient(config);
}