import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { Product } from '../../domain/models/product.model';
import type { CatalogOption } from '../data/catalog.models';
import { BrandsResource } from '../resources/brands.resource';
import { CategoriesResource } from '../resources/categories.resource';
import { ProductsResource } from '../resources/products.resource';
import { CatalogResource } from './catalog.resource';

class FakeProducts {
  readonly items = signal<Product[]>([]);
  readonly nextCursor = signal<string | null>(null);
  readonly hasMore = signal(false);
  readonly isLoading = signal(false);
  readonly error = signal<unknown>(undefined);
  readonly brandFilter = signal<string | null>(null);
  readonly categoryFilter = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly sortTerm = signal<string | null>(null);
  readonly setSearch = vi.fn();
  readonly setSort = vi.fn();
  readonly setBrand = vi.fn();
  readonly setCategory = vi.fn();
  readonly setPriceRange = vi.fn();
  readonly setInStock = vi.fn();
  readonly resetFilters = vi.fn();
  readonly loadMore = vi.fn();
  readonly page = { isLoading: this.isLoading, error: this.error };
}

class FakeOptions {
  readonly options = signal<CatalogOption[]>([]);
}

describe('CatalogResource', () => {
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
        { provide: ProductsResource, useValue: products },
        { provide: BrandsResource, useValue: brands },
        { provide: CategoriesResource, useValue: categories },
      ],
    });
    catalog = TestBed.inject(CatalogResource);
  });

  it('exposes product, loading, error and option signals from the three resources', () => {
    expect(catalog.items).toBe(products.items);
    expect(catalog.nextCursor).toBe(products.nextCursor);
    expect(catalog.hasMore).toBe(products.hasMore);
    expect(catalog.loading).toBe(products.isLoading);
    expect(catalog.error).toBe(products.error);
    expect(catalog.brandOptions).toBe(brands.options);
    expect(catalog.categoryOptions).toBe(categories.options);
    expect(catalog.brandFilter).toBe(products.brandFilter);
    expect(catalog.categoryFilter).toBe(products.categoryFilter);
    expect(catalog.searchTerm).toBe(products.searchTerm);
    expect(catalog.sortTerm).toBe(products.sortTerm);
  });

  it('delegates every filter mutation and loadMore to the products resource', () => {
    catalog.setSearch('pollo');
    catalog.setSort('price_asc');
    catalog.setBrand('Bark');
    catalog.setCategory('Snacks');
    catalog.setPriceRange(1, 2);
    catalog.setInStock(true);
    catalog.resetFilters();
    catalog.loadMore();

    expect(products.setSearch).toHaveBeenCalledWith('pollo');
    expect(products.setSort).toHaveBeenCalledWith('price_asc');
    expect(products.setBrand).toHaveBeenCalledWith('Bark');
    expect(products.setCategory).toHaveBeenCalledWith('Snacks');
    expect(products.setPriceRange).toHaveBeenCalledWith(1, 2);
    expect(products.setInStock).toHaveBeenCalledWith(true);
    expect(products.resetFilters).toHaveBeenCalledOnce();
    expect(products.loadMore).toHaveBeenCalledOnce();
  });
});
