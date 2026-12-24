export type ProductSort = 'newest' | 'price_asc' | 'price_desc';

export interface ProductImage {
  id: string;
  slot: string;
  file: string;
  url: string;
  alt: string | null;
  position: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  priceCents: number;
  stock: number;
  brand: string | null;
  categoryId: string | null;
  brandId: string | null;
  createdAt: Date;
  images?: ProductImage[];
  brandRef?: Brand | null;
  category?: Category | null;
}

export interface ListProductsQuery {
  limit: number;
  cursor?: string;
  search?: string;
  brandId?: string;
  categoryId?: string;
  brandIds?: string[];
  categoryIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort: ProductSort;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
}