import { PRODUCT_VIEW_DEFAULTS } from '../../application/product-view.model';
import type { Product } from '../../domain/models/product.model';

export interface ProductImageDto {
  url: string;
  slot?: string;
}

export interface ProductRefDto {
  id?: string;
  name?: string;
  slug?: string;
}

export interface ProductDto {
  id: string;
  sku?: string;
  name: string;
  description?: string;
  priceCents: number;
  imageUrl?: string;
  thumbnailUrl?: string;
  images?: ProductImageDto[];
  brand?: ProductRefDto | string | null;
  rating?: number;
  reviews?: number;
  category?: ProductRefDto | string | null;
  stock?: number;
}

export interface ProductPageDto {
  items: ProductDto[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
}

function refName(ref: ProductRefDto | string | null | undefined): string | undefined {
  if (!ref) return undefined;
  return typeof ref === 'string' ? ref : ref.name;
}

function primaryImage(dto: ProductDto): string {
  if (dto.thumbnailUrl) return dto.thumbnailUrl;
  if (dto.imageUrl) return dto.imageUrl;
  const images = dto.images ?? [];
  return images.find((i) => i.slot === 'front')?.url ?? images[0]?.url ?? '';
}

export function toProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    name: dto.name,
    price: dto.priceCents / 100,
    image: primaryImage(dto),
    imageAlt: dto.name,
    brand: refName(dto.brand) ?? PRODUCT_VIEW_DEFAULTS.brand,
    rating: dto.rating ?? PRODUCT_VIEW_DEFAULTS.rating,
    reviews: dto.reviews ?? PRODUCT_VIEW_DEFAULTS.reviews,
    category: refName(dto.category) ?? PRODUCT_VIEW_DEFAULTS.category,
    ...(dto.stock !== undefined ? { stock: dto.stock } : {}),
  };
}
