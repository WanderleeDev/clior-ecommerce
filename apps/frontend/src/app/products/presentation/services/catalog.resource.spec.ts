import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Product } from '../../domain/models/product.model';
import type { ProductPage } from '../data/catalog.models';
import { CATALOG_PAGE_SIZE, CatalogResource } from './catalog.resource';

const makeProduct = (id: string, brand = 'Clior'): Product => ({
  id,
  brand,
  name: `Producto ${id}`,
  price: 10,
  rating: 4,
  reviews: 2,
  image: '/image.png',
  imageAlt: 'Imagen',
  category: 'Alimento',
});

const makePage = (
  items: Product[],
  nextCursor: string | null,
  hasMore: boolean,
): ProductPage => ({ items, nextCursor, prevCursor: null, hasMore });

async function settle(): Promise<void> {
  for (let index = 0; index < 6; index++) {
    await Promise.resolve();
  }
  TestBed.flushEffects();
}

describe('CatalogResource', () => {
  let catalog: CatalogResource;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    catalog = TestBed.inject(CatalogResource);
    http = TestBed.inject(HttpTestingController);
    TestBed.flushEffects();
  });

  afterEach(() => http.verify());

  function productRequest(): ReturnType<HttpTestingController['expectOne']> {
    return http.expectOne((request) => request.url === '/api/products');
  }

  async function flushOptions(): Promise<void> {
    http
      .expectOne((request) => request.url === '/api/brands')
      .flush([
        { id: 'b1', name: 'Clior' },
        { id: 'b2', name: 'Bark' },
      ]);
    http
      .expectOne((request) => request.url === '/api/categories')
      .flush([
        { id: 'c1', name: 'Alimento' },
        { id: 'c2', name: 'Snacks' },
      ]);
    await settle();
  }

  it('loads the first page with the declared limit and exposes real brand and category options', async () => {
    const first = productRequest();
    expect(first.request.method).toBe('GET');
    expect(first.request.params.get('limit')).toBe(String(CATALOG_PAGE_SIZE));
    expect(first.request.params.has('cursor')).toBe(false);
    first.flush(makePage([makeProduct('1'), makeProduct('2')], null, false));
    await flushOptions();
    await settle();

    expect(catalog.items()).toHaveLength(2);
    expect(catalog.brandOptions().map((option) => option.name)).toEqual(['Clior', 'Bark']);
    expect(catalog.categoryOptions().map((option) => option.name)).toEqual(['Alimento', 'Snacks']);
    expect(catalog.hasMore()).toBe(false);
  });

  it('re-fetches on search change, replaces items and cancels the previous request', async () => {
    productRequest().flush(makePage([makeProduct('1')], null, false));
    await flushOptions();

    catalog.setSearch('pollo');
    TestBed.flushEffects();

    const requests = http.match((request) => request.url === '/api/products');
    expect(requests).toHaveLength(1);
    expect(requests[0].request.params.get('search')).toBe('pollo');
    requests[0].flush(makePage([makeProduct('9')], null, false));
    await settle();

    expect(catalog.items().map((product) => product.id)).toEqual(['9']);
  });

  it('appends the next cursor page instead of replacing accumulated items', async () => {
    productRequest().flush(makePage([makeProduct('1')], 'cursor-2', true));
    await flushOptions();
    expect(catalog.hasMore()).toBe(true);

    catalog.loadMore();
    TestBed.flushEffects();

    const next = productRequest();
    expect(next.request.params.get('cursor')).toBe('cursor-2');
    next.flush(makePage([makeProduct('2')], null, false));
    await settle();

    expect(catalog.items().map((product) => product.id)).toEqual(['1', '2']);
    expect(catalog.nextCursor()).toBeNull();
    expect(catalog.hasMore()).toBe(false);
  });

  it('ignores loadMore without a next cursor and ignores repeated calls while loading', async () => {
    productRequest().flush(makePage([makeProduct('1')], null, false));
    await flushOptions();

    catalog.loadMore();
    TestBed.flushEffects();
    expect(http.match((request) => request.url === '/api/products')).toHaveLength(0);
  });

  it('resolves a selected brand name to its id in the outgoing query', async () => {
    productRequest().flush(makePage([makeProduct('1')], null, false));
    await flushOptions();

    catalog.setBrand('Bark');
    TestBed.flushEffects();

    const filtered = productRequest();
    expect(filtered.request.params.get('brandId')).toBe('b2');
    filtered.flush(makePage([makeProduct('2', 'Bark')], null, false));
    await settle();
  });

  it('maps sort and category selections to query parameters', async () => {
    productRequest().flush(makePage([makeProduct('1')], null, false));
    await flushOptions();

    catalog.setSort('price-asc');
    catalog.setCategory('Snacks');
    TestBed.flushEffects();

    const filtered = productRequest();
    expect(filtered.request.params.get('sort')).toBe('price-asc');
    expect(filtered.request.params.get('categoryId')).toBe('c2');
    filtered.flush(makePage([makeProduct('3')], null, false));
    await settle();
  });
});
