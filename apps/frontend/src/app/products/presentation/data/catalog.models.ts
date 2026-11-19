import type { Product } from '../../domain/models/product.model';

export interface ProductPage {
  items: Product[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
}

export interface CatalogOption {
  id: string;
  name: string;
}

export interface CatalogFilters {
  search: string;
  sort: string | null;
  brand: string | null;
  category: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean | null;
}

export interface ProductQuery {
  limit: number;
  cursor: string | null;
  categoryId: string | null;
  brandId: string | null;
  search: string;
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean | null;
  sort: string | null;
}

export const EMPTY_FILTERS: CatalogFilters = {
  search: '',
  sort: null,
  brand: null,
  category: null,
  minPrice: null,
  maxPrice: null,
  inStock: null,
};
