import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';
import { ViewBrandsUseCase } from '../../../application/view-brands.use-case';
import { ViewCategoriesUseCase } from '../../../application/view-categories.use-case';
import { ViewProductsUseCase } from '../../../application/view-products.use-case';
import { ViewBrandsUsecase } from '../../../domain/ports/in/view-brands.usecase';
import { ViewCategoriesUsecase } from '../../../domain/ports/in/view-categories.usecase';
import { ViewProductsUsecase } from '../../../domain/ports/in/view-products.usecase';
import { BrandRepositoryPort } from '../../../domain/ports/out/brand-repository.port';
import { CategoryRepositoryPort } from '../../../domain/ports/out/category-repository.port';
import { ProductRepositoryPort } from '../../../domain/ports/out/product-repository.port';
import { ProductDomainService } from '../../../domain/services/product-domain.service';
import { HttpBrandAdapter } from '../../../infrastructure/adapters/http-brand.adapter';
import { HttpCategoryAdapter } from '../../../infrastructure/adapters/http-category.adapter';
import { HttpProductAdapter } from '../../../infrastructure/adapters/http-product.adapter';
import { EMPTY_CATALOG_FILTERS } from '../../data/catalog.models';
import { buildProductQuery } from '../../resources/products.resource';
import { BrandsResource } from '../../resources/brands.resource';
import { CategoriesResource } from '../../resources/categories.resource';
import { CatalogResource } from '../../services/catalog.resource';
import { CatalogView } from './catalog-view';

class FakeIO {
  static callback: IntersectionObserverCallback | undefined;
  readonly root = null;
  readonly rootMargin = '';
  readonly thresholds: ReadonlyArray<number> = [];
  constructor(cb: IntersectionObserverCallback) { FakeIO.callback = cb; }
  observe(): void { return; }
  unobserve(): void { return; }
  disconnect(): void { return; }
  takeRecords(): IntersectionObserverEntry[] { return []; }
}

const PAGE = { items: [], nextCursor: null, prevCursor: null, hasMore: false };

describe('CatalogResource public surface is exactly the stateless port', () => {
  it('has only list/brandOptions/categoryOptions and no own instance state', () => {
    TestBed.configureTestingModule({
      providers: [
        CatalogResource,
        { provide: ViewProductsUsecase, useValue: { list: vi.fn(() => of(PAGE)) } },
        { provide: BrandsResource, useValue: { options: signal([]) } },
        { provide: CategoriesResource, useValue: { options: signal([]) } },
      ],
    });
    const catalog = TestBed.inject(CatalogResource);
    expect(Object.getOwnPropertyNames(Object.getPrototypeOf(catalog)).sort())
      .toEqual(['brandOptions', 'categoryOptions', 'constructor', 'list']);
    expect(Object.keys(catalog).sort()).toEqual(['brands', 'categories', 'products']);
    const forbidden = ['items','status','loading','error','nextCursor','hasMore','filterForm','filterModel','setFilters','loadMore','reload'];
    for (const m of forbidden) expect(m in catalog).toBe(false);
  });
});

describe('Form values map to the resource query with boundaries', () => {
  it('empty filters produce only limit and newest sort', () => {
    expect(buildProductQuery({
      filters: { ...EMPTY_CATALOG_FILTERS }, brands: [], categories: [], cursor: null,
    })).toEqual({ limit: 24, sort: 'newest' });
  });
  it('price_desc, case-insensitive option names, search and cursor resolve to ids', () => {
    expect(buildProductQuery({
      filters: { search: 'pollo', sort: 'price_desc', brands: ['bark'], categories: ['snacks'] },
      brands: [{ id: 'b2', name: 'Bark' }],
      categories: [{ id: 'c2', name: 'Snacks' }],
      cursor: 'cur-2',
    })).toEqual({ limit: 24, sort: 'price_desc', brandIds: ['b2'], categoryIds: ['c2'], search: 'pollo', cursor: 'cur-2' });
  });
  it('an unresolvable brand is omitted rather than sent as a raw name', () => {
    const q = buildProductQuery({
      filters: { ...EMPTY_CATALOG_FILTERS, brands: ['Unknown'] },
      brands: [{ id: 'b2', name: 'Bark' }], categories: [], cursor: null,
    });
    expect(q.brandIds).toBeUndefined();
    expect('search' in q).toBe(false);
  });
});

describe('Component-owned resource: debounce boundary and retry', () => {
  let fixture: ComponentFixture<CatalogView>;
  let http: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers();
    FakeIO.callback = undefined;
    vi.stubGlobal('IntersectionObserver', FakeIO);
    await TestBed.configureTestingModule({
      imports: [CatalogView],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), ProductDomainService,
        { provide: ProductRepositoryPort, useClass: HttpProductAdapter },
        { provide: BrandRepositoryPort, useClass: HttpBrandAdapter },
        { provide: CategoryRepositoryPort, useClass: HttpCategoryAdapter },
        { provide: ViewCategoriesUsecase, useClass: ViewCategoriesUseCase },
        { provide: ViewProductsUsecase, useClass: ViewProductsUseCase },
        { provide: ViewBrandsUsecase, useClass: ViewBrandsUseCase },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParams: {} }, queryParams: new BehaviorSubject({}), queryParamMap: new BehaviorSubject(convertToParamMap({})) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CatalogView);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    TestBed.flushEffects();
    http.match((r) => r.url === '/api/products').forEach((r) => r.flush(PAGE));
    http.match((r) => r.url === '/api/brands').forEach((r) => r.flush([]));
    http.match((r) => r.url === '/api/categories').forEach((r) => r.flush([]));
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('does not refetch before 300ms and refetches at the debounce boundary', async () => {
    const searchReqs = () => http.match((r) => r.url === '/api/products').filter((r) => r.request.params.get('search') === 'pollo');
    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'pollo';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(299);
    TestBed.flushEffects();
    fixture.detectChanges();
    expect(searchReqs().length).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    TestBed.flushEffects();
    fixture.detectChanges();
    expect(searchReqs().length).toBeGreaterThan(0);
    searchReqs().forEach((r) => r.flush(PAGE));
  });

  it('shows a retry action on error and reloads the resource when clicked', async () => {
    const select = el.querySelector('select[aria-label="Ordenar productos"]') as HTMLSelectElement;
    select.value = 'price_desc';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    TestBed.flushEffects();
    const reqs = http.match((r) => r.url === '/api/products');
    reqs.forEach((r) => r.error(new ProgressEvent('error')));
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
    const retry = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Reintentar')) as HTMLButtonElement;
    expect(retry).toBeTruthy();
    const before = http.match((r) => r.url === '/api/products').length;
    retry.click();
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
    expect(http.match((r) => r.url === '/api/products').length).toBeGreaterThan(before);
    http.match((r) => r.url === '/api/products').forEach((r) => r.flush(PAGE));
  });
});
