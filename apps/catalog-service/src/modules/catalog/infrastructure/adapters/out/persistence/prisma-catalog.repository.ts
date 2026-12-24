import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  ProductRepositoryPort, BrandRepositoryPort, CategoryRepositoryPort,
} from 'src/modules/catalog/application/ports/out/catalog-repository.port';
import type {
  Product, Brand, Category, ProductImage, ListProductsQuery, Page, ProductSort,
} from 'src/modules/catalog/domain/models/catalog';

const SLOT_ORDER = ['front', 'angle', 'detail', 'lifestyle'];

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(`${createdAt.toISOString()}|${id}`).toString('base64url');
}
function decodeCursor(cursor: string): { createdAt: Date; id: string } | null {
  try {
    const [iso, id] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
    if (!iso || !id) return null;
    return { createdAt: new Date(iso), id };
  } catch {
    return null;
  }
}

@Injectable()
export class PrismaCatalogRepository extends ProductRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private mapImage(r: any): ProductImage {
    return { id: r.id, slot: r.slot, file: r.file, url: r.url, alt: r.alt, position: r.position };
  }

  private mapProduct(r: any): Product {
    const images = (r.images ?? [])
      .map((i: any) => this.mapImage(i))
      .sort((a: ProductImage, b: ProductImage) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
    return {
      id: r.id, sku: r.sku, name: r.name, description: r.description,
      priceCents: r.priceCents, stock: r.stock, brand: r.brand,
      categoryId: r.categoryId, brandId: r.brandId, createdAt: r.createdAt,
      images, brandRef: r.brandRef ?? null, category: r.category ?? null,
    };
  }

  async findPage(q: ListProductsQuery): Promise<Page<Product>> {
    const take = q.limit;
    const cursorData = q.cursor ? decodeCursor(q.cursor) : null;

    const where: any = {};
    if (q.search) where.name = { contains: q.search, mode: 'insensitive' };
    if (q.brandId) where.brandId = q.brandId;
    if (q.brandIds?.length) where.brandId = { in: q.brandIds };
    if (q.categoryId) where.categoryId = q.categoryId;
    if (q.categoryIds?.length) where.categoryId = { in: q.categoryIds };
    if (q.minPrice != null || q.maxPrice != null) {
      where.priceCents = {};
      if (q.minPrice != null) where.priceCents.gte = q.minPrice;
      if (q.maxPrice != null) where.priceCents.lte = q.maxPrice;
    }
    if (q.inStock) where.stock = { gt: 0 };

    const orderBy = this.orderBy(q.sort);

    const rows = await this.prisma.product.findMany({
      where,
      take: take + 1,
      ...(cursorData ? { cursor: { id: cursorData.id }, skip: 1 } : {}),
      orderBy,
      include: { images: true, brandRef: true, category: true },
    });

    const hasMore = rows.length > take;
    const page = rows.slice(0, take);
    const items = page.map((r) => this.mapProduct(r));
    const last = page[page.length - 1];
    const nextCursor = hasMore && last ? encodeCursor(last.createdAt, last.id) : null;

    return { items, nextCursor, prevCursor: null, hasMore };
  }

  private orderBy(sort: ProductSort): any {
    if (sort === 'price_asc') return [{ priceCents: 'asc' }, { id: 'asc' }];
    if (sort === 'price_desc') return [{ priceCents: 'desc' }, { id: 'asc' }];
    return [{ createdAt: 'desc' }, { id: 'desc' }];
  }

  async findByIdOrSku(idOrSku: string): Promise<Product | null> {
    const r = await this.prisma.product.findFirst({
      where: { OR: [{ id: idOrSku }, { sku: idOrSku }] },
      include: { images: true, brandRef: true, category: true },
    });
    return r ? this.mapProduct(r) : null;
  }
}

@Injectable()
export class PrismaBrandRepository extends BrandRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }
  async list(): Promise<Brand[]> {
    const rows = await this.prisma.brand.findMany({ orderBy: { name: 'asc' } });
    return rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, description: r.description, logoUrl: r.logoUrl }));
  }
}

@Injectable()
export class PrismaCategoryRepository extends CategoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }
  async list(): Promise<Category[]> {
    const rows = await this.prisma.category.findMany({ orderBy: { name: 'asc' } });
    return rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, description: r.description, imageUrl: r.imageUrl }));
  }
}