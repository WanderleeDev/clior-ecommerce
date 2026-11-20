import type {
  ProductListQuery,
  ProductPage,
} from '../../domain/ports/out/product-repository.port';
import {
  CATALOG_PAGE_SIZE,
  type CatalogFilterValues,
  type CatalogOption,
} from '../data/catalog.models';

export interface ProductQueryInput {
  filters: CatalogFilterValues;
  brands: CatalogOption[];
  categories: CatalogOption[];
  cursor: string | null;
}

export function buildProductQuery({
  filters,
  brands,
  categories,
  cursor,
}: ProductQueryInput): ProductListQuery {
  const query: ProductListQuery = {
    limit: CATALOG_PAGE_SIZE,
    sort: (filters.sort || 'newest') as ProductListQuery['sort'],
  };
  const brandId = brands.find(
    (option) => option.name.toLowerCase() === filters.brand?.toLowerCase(),
  )?.id;
  if (brandId) query.brandId = brandId;
  const categoryId = categories.find(
    (option) => option.name.toLowerCase() === filters.category?.toLowerCase(),
  )?.id;
  if (categoryId) query.categoryId = categoryId;
  if (filters.search) query.search = filters.search;
  if (cursor) query.cursor = cursor;
  return query;
}

export function emptyProductPage(): ProductPage {
  return { items: [], nextCursor: null, prevCursor: null, hasMore: false };
}
