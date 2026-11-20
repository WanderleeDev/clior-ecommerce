import { PRODUCT_VIEW_DEFAULTS } from '../../application/product-view.model';
import type { Product } from '../../domain/models/product.model';

export interface ProductDto {
  id: string;
  name: string;
  description?: string;
  priceCents: number;
  imageUrl?: string;
  brand?: string;
  rating?: number;
  reviews?: number;
  category?: string;
  stock?: number;
}

export interface ProductPageDto {
  items: ProductDto[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
}

export function toProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    name: dto.name,
    price: dto.priceCents / 100,
    image: dto.imageUrl ?? '',
    imageAlt: dto.name,
    brand: dto.brand ?? PRODUCT_VIEW_DEFAULTS.brand,
    rating: dto.rating ?? PRODUCT_VIEW_DEFAULTS.rating,
    reviews: dto.reviews ?? PRODUCT_VIEW_DEFAULTS.reviews,
    category: dto.category ?? PRODUCT_VIEW_DEFAULTS.category,
    ...(dto.stock !== undefined ? { stock: dto.stock } : {}),
  };
}
