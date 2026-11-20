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
      brand: 'bark',
      category: 'Snacks',
    };

    expect(
      buildProductQuery({ filters, brands, categories, cursor: 'cursor-2' }),
    ).toEqual({
      limit: 24,
      sort: 'price_asc',
      search: 'pollo',
      brandId: 'b2',
      categoryId: 'c2',
      cursor: 'cursor-2',
    });
  });

  it('omits unresolved options and empty search values', () => {
    const query = buildProductQuery({
      filters: { ...EMPTY_CATALOG_FILTERS, brand: 'Unknown', category: 'Unknown' },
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
