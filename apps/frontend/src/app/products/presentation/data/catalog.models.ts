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

export interface CatalogFilterValues {
  search: string;
  sort: string;
  brand: string | null;
  category: string | null;
}

export const EMPTY_CATALOG_FILTERS: CatalogFilterValues = {
  search: '',
  sort: '',
  brand: null,
  category: null,
};

export const CATALOG_PAGE_SIZE = 24;
export const CATALOG_ROW_HEIGHT = 512;
export const CATALOG_COLUMNS = 3;
export const CATALOG_COLUMNS_MOBILE = 1;
export const CATALOG_COLUMNS_TABLET = 2;
export const CATALOG_GAP = 20;

export const EMPTY_FILTERS: CatalogFilters = {
  search: '',
  sort: null,
  brand: null,
  category: null,
  minPrice: null,
  maxPrice: null,
  inStock: null,
};
