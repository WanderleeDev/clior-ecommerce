import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, type Observable } from 'rxjs';
import { vi } from 'vitest';
import type { Product } from '../../domain/models/product.model';
import { ViewProductsUsecase } from '../../domain/ports/in/view-products.usecase';
import type {
  ProductListQuery,
  ProductPage,
} from '../../domain/ports/out/product-repository.port';
import { BrandsResource } from './brands.resource';
import { CategoriesResource } from './categories.resource';
import { CATALOG_PAGE_SIZE, ProductsResource } from './products.resource';

const product = (id: string): Product => ({
  id,
  brand: 'Clior',
  name: `Producto ${id}`,
  price: 10,
  rating: 0,
  reviews: 0,
  image: '/img.png',
  imageAlt: 'Imagen',
  category: '',
});

const page = (
  items: Product[],
  nextCursor: string | null = null,
  hasMore = false,
): ProductPage => ({ items, nextCursor, prevCursor: null, hasMore });

class FakeProducts extends ViewProductsUsecase {
  readonly queries: ProductListQuery[] = [];
  readonly pages: ProductPage[] = [];

  override list(query: ProductListQuery): Observable<ProductPage> {
    this.queries.push(query);
    return of(this.pages.shift() ?? page([]));
  }

  override view(): Observable<never> {
    throw new Error('unused');
  }
}

class FakeBrands {
  readonly options = signal<Array<{ id: string; name: string }>>([]);
}

class FakeCategories {
  readonly options = signal<Array<{ id: string; name: string }>>([]);
}

describe('ProductsResource', () => {
  let usecase: FakeProducts;
  let brands: FakeBrands;
  let categories: FakeCategories;
  let resource: ProductsResource;

  beforeEach(() => {
    vi.useFakeTimers();
    usecase = new FakeProducts();
    brands = new FakeBrands();
    categories = new FakeCategories();
    TestBed.configureTestingModule({
      providers: [
        ProductsResource,
        { provide: ViewProductsUsecase, useValue: usecase },
        { provide: BrandsResource, useValue: brands },
        { provide: CategoriesResource, useValue: categories },
      ],
    });
    resource = TestBed.inject(ProductsResource);
  });

  afterEach(() => vi.useRealTimers());

  async function settle(): Promise<void> {
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    TestBed.flushEffects();
    resource.items();
  }

  it('loads the first page through the usecase with the declared limit and newest sort', async () => {
    usecase.pages.push(page([product('1'), product('2')]));
    await settle();

    expect(usecase.queries).toHaveLength(1);
    expect(usecase.queries[0].limit).toBe(CATALOG_PAGE_SIZE);
    expect(usecase.queries[0].sort).toBe('newest');
    expect(resource.items().map((item) => item.id)).toEqual(['1', '2']);
    expect(resource.hasMore()).toBe(false);
    expect(resource.nextCursor()).toBeNull();
  });

  it('debounces search by 300ms and replaces the accumulated items', async () => {
    usecase.pages.push(page([product('1')]));
    await settle();

    resource.setSearch('pollo');
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(299);
    expect(usecase.queries).toHaveLength(1);

    usecase.pages.push(page([product('9')]));
    await vi.advanceTimersByTimeAsync(1);
    await settle();

    expect(usecase.queries[1].search).toBe('pollo');
    expect(resource.items().map((item) => item.id)).toEqual(['9']);
  });

  it('appends the next cursor page through linkedSignal without a manual items.set', async () => {
    usecase.pages.push(page([product('1')], 'cursor-2', true));
    await settle();
    expect(resource.hasMore()).toBe(true);

    resource.loadMore();
    usecase.pages.push(page([product('2')]));
    await settle();

    expect(usecase.queries[1].cursor).toBe('cursor-2');
    expect(resource.items().map((item) => item.id)).toEqual(['1', '2']);
    expect(resource.nextCursor()).toBeNull();
    expect(resource.hasMore()).toBe(false);
  });

  it('ignores loadMore without a next cursor', async () => {
    usecase.pages.push(page([product('1')]));
    await settle();

    resource.loadMore();
    await settle();

    expect(usecase.queries).toHaveLength(1);
  });

  it('resolves selected brand and category names to their ids in the query', async () => {
    brands.options.set([{ id: 'b2', name: 'Bark' }]);
    categories.options.set([{ id: 'c2', name: 'Snacks' }]);
    usecase.pages.push(page([product('1')]));
    await settle();

    resource.setBrand('Bark');
    resource.setCategory('Snacks');
    await settle();

    expect(usecase.queries[1].brandId).toBe('b2');
    expect(usecase.queries[1].categoryId).toBe('c2');
  });

  it('exposes isLoading and error from the framework resource', async () => {
    expect(resource.page.isLoading()).toBe(true);

    usecase.pages.push(page([product('1')]));
    await settle();
    expect(resource.page.isLoading()).toBe(false);
    expect(resource.page.error()).toBeUndefined();
  });


  it('refetches with the new sort when setSort changes', async () => {
    usecase.pages.push(page([product('1')]));
    await settle();
    expect(usecase.queries[0].sort).toBe('newest');

    resource.setSort('price_asc');
    usecase.pages.push(page([product('2')]));
    await settle();

    expect(usecase.queries).toHaveLength(2);
    expect(usecase.queries[1].sort).toBe('price_asc');
  });
});
