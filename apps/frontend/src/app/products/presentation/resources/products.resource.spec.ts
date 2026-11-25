import type { CatalogFilterValues } from '../data/catalog.models';
import { EMPTY_CATALOG_FILTERS } from '../data/catalog.models';
import { buildProductQuery, emptyProductPage } from './products.resource';

const brands = [
  { id: 'b1', name: 'Clior' },
  { id: 'b2', name: 'Bark' },
];
const categories = [
  { id: 'c1', name: 'Alimento' },
  { id: 'c2', name: 'Snacks' },
];

describe('buildProductQuery', () => {
  it('uses the declared page size and newest sort by default', () => {
    expect(
      buildProductQuery({
        filters: { ...EMPTY_CATALOG_FILTERS },
        brands,
        categories,
        cursor: null,
      }),
    ).toEqual({ limit: 24, sort: 'newest' });
  });

  it('maps the shared form value to API params and resolves option names to ids', () => {
    const filters: CatalogFilterValues = {
      search: 'pollo',
      sort: 'price_asc',
      brands: ['bark'],
      categories: ['Snacks'],
    };

    expect(
      buildProductQuery({ filters, brands, categories, cursor: 'cursor-2' }),
    ).toEqual({
      limit: 24,
      sort: 'price_asc',
      search: 'pollo',
      brandIds: ['b2'],
      categoryIds: ['c2'],
      cursor: 'cursor-2',
    });
  });

  it('resolves two brands and two categories into plural id arrays', () => {
    const filters: CatalogFilterValues = {
      ...EMPTY_CATALOG_FILTERS,
      brands: ['Bark', 'Clior'],
      categories: ['Snacks', 'Alimento'],
    };

    const query = buildProductQuery({ filters, brands, categories, cursor: null });

    expect(query.brandIds).toEqual(['b2', 'b1']);
    expect(query.categoryIds).toEqual(['c2', 'c1']);
    expect(query.brandId).toBeUndefined();
    expect(query.categoryId).toBeUndefined();
  });

  it('dedupes case-insensitive repeated names before resolving them', () => {
    const query = buildProductQuery({
      filters: { ...EMPTY_CATALOG_FILTERS, brands: ['Bark', 'bark', 'BARK'] },
      brands,
      categories,
      cursor: null,
    });

    expect(query.brandIds).toEqual(['b2']);
  });

  it('ignores unknown names and never sends them to the API', () => {
    const query = buildProductQuery({
      filters: {
        ...EMPTY_CATALOG_FILTERS,
        brands: ['Unknown', 'Bark'],
        categories: ['Nope'],
      },
      brands,
      categories,
      cursor: null,
    });

    expect(query.brandIds).toEqual(['b2']);
    expect(query.categoryIds).toBeUndefined();
  });

  it('omits unresolved options and empty search values', () => {
    const query = buildProductQuery({
      filters: { ...EMPTY_CATALOG_FILTERS, brands: ['Unknown'], categories: ['Unknown'] },
      brands,
      categories,
      cursor: null,
    });

    expect(query).toEqual({ limit: 24, sort: 'newest' });
    expect(emptyProductPage()).toEqual({
      items: [],
      nextCursor: null,
      prevCursor: null,
      hasMore: false,
    });
  });
});
