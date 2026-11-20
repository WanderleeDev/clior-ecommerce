import { CdkFixedSizeVirtualScroll, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, type ParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { ViewBrandsUseCase } from '../../../application/view-brands.use-case';
import { ViewCategoriesUseCase } from '../../../application/view-categories.use-case';
import { ViewProductsUseCase } from '../../../application/view-products.use-case';
import type { Product } from '../../../domain/models/product.model';
import { ViewBrandsUsecase } from '../../../domain/ports/in/view-brands.usecase';
import { ViewCategoriesUsecase } from '../../../domain/ports/in/view-categories.usecase';
import { ViewProductsUsecase } from '../../../domain/ports/in/view-products.usecase';
import { BrandRepositoryPort } from '../../../domain/ports/out/brand-repository.port';
import { CategoryRepositoryPort } from '../../../domain/ports/out/category-repository.port';
import {
  type ProductPage,
  ProductRepositoryPort,
} from '../../../domain/ports/out/product-repository.port';
import { ProductDomainService } from '../../../domain/services/product-domain.service';
import { HttpBrandAdapter } from '../../../infrastructure/adapters/http-brand.adapter';
import { HttpCategoryAdapter } from '../../../infrastructure/adapters/http-category.adapter';
import { HttpProductAdapter } from '../../../infrastructure/adapters/http-product.adapter';
import { CATALOG_ROW_HEIGHT } from '../../services/catalog.resource';
import { ProductListView } from './product-list.view';

class FakeIntersectionObserver {
  static callback: IntersectionObserverCallback | undefined;
  static observed: Element[] = [];
  static disconnects = 0;

  readonly root: Element | Document | null;
  readonly rootMargin: string;
  readonly thresholds: ReadonlyArray<number>;

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    FakeIntersectionObserver.callback = callback;
    this.root = options?.root ?? null;
    this.rootMargin = options?.rootMargin ?? '';
    this.thresholds = [];
  }

  observe(element: Element): void {
    FakeIntersectionObserver.observed.push(element);
  }

  unobserve(): void {
    return;
  }

  disconnect(): void {
    FakeIntersectionObserver.disconnects++;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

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

const manyProducts = (count: number): Product[] =>
  Array.from({ length: count }, (_, index) => makeProduct(String(index)));

describe('ProductListView owning the catalog resource', () => {
  let params$: BehaviorSubject<ParamMap>;
  let fixture: ComponentFixture<ProductListView>;
  let el: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    vi.useFakeTimers();
    params$ = new BehaviorSubject<ParamMap>(convertToParamMap({}));
    FakeIntersectionObserver.callback = undefined;
    FakeIntersectionObserver.observed = [];
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);

    await TestBed.configureTestingModule({
      imports: [ProductListView],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProductDomainService,
        { provide: ProductRepositoryPort, useClass: HttpProductAdapter },
        { provide: BrandRepositoryPort, useClass: HttpBrandAdapter },
        { provide: CategoryRepositoryPort, useClass: HttpCategoryAdapter },
        { provide: ViewCategoriesUsecase, useClass: ViewCategoriesUseCase },
        { provide: ViewProductsUsecase, useClass: ViewProductsUseCase },
        { provide: ViewBrandsUsecase, useClass: ViewBrandsUseCase },
        { provide: ActivatedRoute, useValue: { queryParamMap: params$ } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductListView);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    TestBed.flushEffects();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function settle(): Promise<void> {
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    TestBed.flushEffects();
    fixture.detectChanges();
  }

  function productsRequests() {
    return http.match((request) => request.url === '/api/products');
  }

  function last<T>(items: T[]): T | undefined {
    return items[items.length - 1];
  }

  async function flushProducts(page: ProductPage): Promise<void> {
    productsRequests().forEach((request) => request.flush(page));
    await settle();
  }

  async function flushOptions(
    trailingPage: ProductPage = makePage([], null, false),
  ): Promise<void> {
    http
      .match((request) => request.url === '/api/brands')
      .forEach((request) =>
        request.flush([
          { id: 'b1', name: 'Clior' },
          { id: 'b2', name: 'Bark' },
        ]),
      );
    http
      .match((request) => request.url === '/api/categories')
      .forEach((request) =>
        request.flush([
          { id: 'c1', name: 'Alimento' },
          { id: 'c2', name: 'Snacks' },
        ]),
      );
    await settle();
    await flushProducts(trailingPage);
  }

  function sizeViewport(): void {
    const viewport = fixture.debugElement.query(
      By.directive(CdkVirtualScrollViewport),
    ).componentInstance as CdkVirtualScrollViewport;
    const element = viewport.getElementRef().nativeElement as HTMLElement;
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
      height: 640,
      width: 1200,
      bottom: 640,
      left: 0,
      right: 1200,
      top: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    viewport.checkViewportSize();
    fixture.detectChanges();
  }

  it('renders a fixed-size virtual viewport and mounts only visible rows from the page', async () => {
    await flushProducts(makePage(manyProducts(400), null, false));
    await flushOptions();
    sizeViewport();

    const viewportElement = el.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;
    expect(viewportElement).toBeTruthy();
    expect(viewportElement.style.height).toBe('640px');
    const strategy = fixture.debugElement
      .query(By.directive(CdkFixedSizeVirtualScroll))
      .injector.get(CdkFixedSizeVirtualScroll);
    expect(strategy.itemSize).toBe(CATALOG_ROW_HEIGHT);
    expect(el.querySelectorAll('app-product-card').length).toBeLessThan(40);
  });

  it('shows real brand and category options from the API in the filter groups', async () => {
    await flushProducts(makePage([makeProduct('1')], null, false));
    await flushOptions();
    await flushProducts(makePage([makeProduct('1')], null, false));

    const text = el.textContent ?? '';
    expect(text).toContain('Clior');
    expect(text).toContain('Bark');
    expect(text).toContain('Alimento');
    expect(text).toContain('Snacks');
  });

  it('flows the search value of the owned form into the API query after the debounce', async () => {
    await flushProducts(makePage([makeProduct('1')], null, false));
    await flushOptions();

    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'pollo';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(300);
    await settle();

    const filtered = productsRequests();
    expect(last(filtered)?.request.params.get('search')).toBe('pollo');
    filtered.forEach((request) => request.flush(makePage([makeProduct('2')], null, false)));
    await settle();

    expect(el.textContent).toContain('Producto 2');
  });

  it('refetches with the sort chosen in the owned form', async () => {
    await flushProducts(makePage([makeProduct('1')], null, false));
    await flushOptions();

    const select = el.querySelector(
      'select[aria-label="Ordenar productos"]',
    ) as HTMLSelectElement;
    select.value = 'price_desc';
    select.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();

    const filtered = productsRequests();
    expect(last(filtered)?.request.params.get('sort')).toBe('price_desc');
    filtered.forEach((request) => request.flush(makePage([makeProduct('2')], null, false)));
    await settle();

    expect(el.textContent).toContain('Ordenar: Mayor precio');
  });

  it('resolves brand and category names chosen in the form to ids in the query', async () => {
    await flushProducts(makePage([makeProduct('1')], null, false));
    await flushOptions();

    for (const group of Array.from(el.querySelectorAll('details.filter-item'))) {
      const labels = Array.from(group.querySelectorAll('label')) as HTMLLabelElement[];
      const target = labels.find((label) =>
        ['Bark', 'Snacks'].includes(label.textContent?.trim() ?? ''),
      );
      const checkbox = (target ?? labels[0]).querySelector(
        'input[type="checkbox"]',
      ) as HTMLInputElement;
      checkbox.click();
    }
    await settle();

    const filtered = productsRequests();
    expect(last(filtered)?.request.params.get('brandId')).toBe('b2');
    expect(last(filtered)?.request.params.get('categoryId')).toBe('c2');
    filtered.forEach((request) => request.flush(makePage([makeProduct('2')], null, false)));
    await settle();
  });

  it('clears every form value and refetches the unfiltered catalog on Borrar', async () => {
    await flushProducts(makePage([makeProduct('1')], null, false));
    await flushOptions();

    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'croquetas';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const select = el.querySelector(
      'select[aria-label="Ordenar productos"]',
    ) as HTMLSelectElement;
    select.value = 'price_asc';
    select.dispatchEvent(new Event('input', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(300);
    await settle();
    productsRequests().forEach((request) => request.flush(makePage([], null, false)));
    await settle();

    const clear = Array.from(el.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Borrar'),
    ) as HTMLButtonElement;
    clear.click();
    await settle();

    expect(input.value).toBe('');
    expect(select.value).toBe('');
    expect(el.textContent).toContain('Ordenar: Más vendidos');
    const reset = productsRequests();
    expect(last(reset)?.request.params.get('search')).toBeNull();
    expect(last(reset)?.request.params.get('sort')).toBe('newest');
    expect(last(reset)?.request.params.get('brandId')).toBeNull();
    reset.forEach((request) => request.flush(makePage([makeProduct('3')], null, false)));
    await settle();
  });

  it('keeps /catalogo?marca=<name> by sending the resolved brandId to the API', async () => {
    await flushProducts(makePage([makeProduct('1')], null, false));
    await flushOptions();

    params$.next(convertToParamMap({ marca: 'Bark' }));
    TestBed.flushEffects();
    await settle();

    const filtered = productsRequests();
    expect(last(filtered)?.request.params.get('brandId')).toBe('b2');
    filtered.forEach((request) =>
      request.flush(makePage([makeProduct('2', 'Bark'), makeProduct('3', 'Clior')], null, false)),
    );
    await settle();

    expect(el.textContent).toContain('Mostrando productos de Bark');
    expect(el.querySelectorAll('app-product-card').length).toBeGreaterThan(0);
    expect(el.textContent).toContain('Producto 3');
  });

  it('loads the next cursor page when the sentinel intersects', async () => {
    const firstPage = makePage([makeProduct('1')], 'cursor-2', true);
    await flushProducts(firstPage);
    await flushOptions(firstPage);

    expect(FakeIntersectionObserver.observed.length).toBeGreaterThan(0);
    expect(FakeIntersectionObserver.callback).toBeTypeOf('function');
    FakeIntersectionObserver.callback?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    await settle();

    const next = productsRequests();
    expect(last(next)?.request.params.get('cursor')).toBe('cursor-2');
    next.forEach((request) => request.flush(makePage([makeProduct('2')], null, false)));
    await settle();

    expect(el.querySelectorAll('app-product-card').length).toBeGreaterThan(0);
  });
});
