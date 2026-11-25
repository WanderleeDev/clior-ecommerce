import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  type ProductListQuery,
  type ProductPage,
  ProductRepositoryPort,
} from '../../domain/ports/out/product-repository.port';
import { HttpProductAdapter } from './http-product.adapter';

describe('HttpProductAdapter', () => {
  let adapter: ProductRepositoryPort;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ProductRepositoryPort, useClass: HttpProductAdapter },
      ],
    });
    adapter = TestBed.inject(ProductRepositoryPort);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('findPage maps every filter to query params and the paginated DTO to the view model', () => {
    const query: ProductListQuery = {
      limit: 2,
      cursor: 'cur',
      categoryId: 'gatos',
      brandId: 'ricocat',
      search: 'arena',
      minPrice: 1000,
      maxPrice: 5000,
      inStock: true,
      sort: 'price_asc',
    };
    let result: ProductPage | undefined;
    adapter.findPage(query).subscribe((value) => (result = value));

    const request = http.expectOne((req) => req.url === '/api/products');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('limit')).toBe('2');
    expect(request.request.params.get('cursor')).toBe('cur');
    expect(request.request.params.get('categoryId')).toBe('gatos');
    expect(request.request.params.get('brandId')).toBe('ricocat');
    expect(request.request.params.get('search')).toBe('arena');
    expect(request.request.params.get('minPrice')).toBe('1000');
    expect(request.request.params.get('maxPrice')).toBe('5000');
    expect(request.request.params.get('inStock')).toBe('true');
    expect(request.request.params.get('sort')).toBe('price_asc');

    request.flush({
      items: [
        {
          id: 'p1',
          name: 'Arena',
          description: 'Arena aglomerante',
          priceCents: 5990,
          imageUrl: '/img.png',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      nextCursor: 'next',
      prevCursor: 'prev',
      hasMore: true,
    });

    expect(result).toEqual({
      items: [
        {
          id: 'p1',
          brand: '',
          name: 'Arena',
          price: 59.9,
          rating: 0,
          reviews: 0,
          image: '/img.png',
          imageAlt: 'Arena',
          category: '',
        },
      ],
      nextCursor: 'next',
      prevCursor: 'prev',
      hasMore: true,
    });
  });

  it('findPage appends every plural brand and category id as a repeated param', () => {
    let result: ProductPage | undefined;
    adapter
      .findPage({
        limit: 5,
        sort: 'newest',
        brandIds: ['b1', 'b2'],
        categoryIds: ['c1', 'c2'],
      })
      .subscribe((value) => (result = value));

    const request = http.expectOne((req) => req.url === '/api/products');
    expect(request.request.params.getAll('brandIds')).toEqual(['b1', 'b2']);
    expect(request.request.params.getAll('categoryIds')).toEqual(['c1', 'c2']);
    request.flush({ items: [], nextCursor: null, prevCursor: null, hasMore: false });

    expect(result).toEqual({ items: [], nextCursor: null, prevCursor: null, hasMore: false });
  });

  it('findPage omits optional params that are not supplied', () => {
    let result: ProductPage | undefined;
    adapter.findPage({ limit: 5, sort: 'newest' }).subscribe((value) => (result = value));

    const request = http.expectOne((req) => req.url === '/api/products');
    expect([...request.request.params.keys()]).toEqual(['limit', 'sort']);
    request.flush({ items: [], nextCursor: null, prevCursor: null, hasMore: false });

    expect(result).toEqual({ items: [], nextCursor: null, prevCursor: null, hasMore: false });
  });

  it('getById fetches a single product and maps the DTO', () => {
    let result: { id: string; price: number } | undefined;
    adapter.getById('p1').subscribe((value) => (result = value));

    const request = http.expectOne('/api/products/p1');
    expect(request.request.method).toBe('GET');
    request.flush({ id: 'p1', name: 'X', description: 'd', priceCents: 1000 });

    expect(result).toEqual({
      id: 'p1',
      brand: '',
      name: 'X',
      price: 10,
      rating: 0,
      reviews: 0,
      image: '',
      imageAlt: 'X',
      category: '',
    });
  });
});
