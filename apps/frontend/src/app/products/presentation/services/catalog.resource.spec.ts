import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, type Observable } from 'rxjs';
import { vi } from 'vitest';
import { ViewProductsUsecase } from '../../domain/ports/in/view-products.usecase';
import type {
  ProductListQuery,
  ProductPage,
} from '../../domain/ports/out/product-repository.port';
import type { CatalogOption } from '../data/catalog.models';
import { BrandsResource } from '../resources/brands.resource';
import { CategoriesResource } from '../resources/categories.resource';
import { CatalogResource } from './catalog.resource';

const emptyPage: ProductPage = {
  items: [],
  nextCursor: null,
  prevCursor: null,
  hasMore: false,
};

class FakeProducts {
  readonly list = vi.fn((): Observable<ProductPage> => of(emptyPage));
}

class FakeOptions {
  readonly options = signal<CatalogOption[]>([]);
}

describe('CatalogResource port', () => {
  let products: FakeProducts;
  let brands: FakeOptions;
  let categories: FakeOptions;
  let catalog: CatalogResource;

  beforeEach(() => {
    products = new FakeProducts();
    brands = new FakeOptions();
    categories = new FakeOptions();
    TestBed.configureTestingModule({
      providers: [
        CatalogResource,
        { provide: ViewProductsUsecase, useValue: products },
        { provide: BrandsResource, useValue: brands },
        { provide: CategoriesResource, useValue: categories },
      ],
    });
    catalog = TestBed.inject(CatalogResource);
  });

  it('lists products through the usecase with the given query', () => {
    const query: ProductListQuery = { limit: 24, sort: 'price_asc', search: 'pollo' };
    let received: ProductPage | undefined;

    catalog.list(query).subscribe((page) => (received = page));

    expect(products.list).toHaveBeenCalledExactlyOnceWith(query);
    expect(received).toBe(emptyPage);
  });

  it('exposes brand and category option signals from the read resources', () => {
    expect(catalog.brandOptions).toBe(brands.options);
    expect(catalog.categoryOptions).toBe(categories.options);
  });

  it('does not expose stateful resource members', () => {
    const stateful = [
      'items',
      'status',
      'loading',
      'error',
      'nextCursor',
      'hasMore',
      'filterForm',
      'filterModel',
      'setFilters',
      'setSearch',
      'setSort',
      'setBrand',
      'setCategory',
      'setPriceRange',
      'setInStock',
      'resetFilters',
      'loadMore',
      'reload',
    ];

    for (const member of stateful) {
      expect(member in catalog, `${member} must not be on the facade`).toBe(false);
    }
  });
});
