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

export const CATALOG_PAGE_SIZE = 24;
export const CATALOG_ROW_HEIGHT = 480;
export const CATALOG_COLUMNS = 4;

export const EMPTY_FILTERS: CatalogFilters = {
  search: '',
  sort: null,
  brand: null,
  category: null,
  minPrice: null,
  maxPrice: null,
  inStock: null,
};
