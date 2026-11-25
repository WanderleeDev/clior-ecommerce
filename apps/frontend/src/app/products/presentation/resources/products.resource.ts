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
  const resolveIds = (names: string[], options: CatalogOption[]): string[] => {
    const ids = names
      .map((name) => options.find((option) => option.name.toLowerCase() === name.toLowerCase())?.id)
      .filter((id): id is string => Boolean(id));
    return [...new Set(ids)];
  };
  const brandIds = resolveIds(filters.brands ?? [], brands);
  if (brandIds.length) query.brandIds = brandIds;
  const categoryIds = resolveIds(filters.categories ?? [], categories);
  if (categoryIds.length) query.categoryIds = categoryIds;
  if (filters.search) query.search = filters.search;
  if (cursor) query.cursor = cursor;
  return query;
}

export function emptyProductPage(): ProductPage {
  return { items: [], nextCursor: null, prevCursor: null, hasMore: false };
}
