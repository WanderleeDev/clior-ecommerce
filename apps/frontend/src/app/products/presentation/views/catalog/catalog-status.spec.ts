import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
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
import type { ProductPage } from '../../../domain/ports/out/product-repository.port';
import { ProductRepositoryPort } from '../../../domain/ports/out/product-repository.port';
import { ProductDomainService } from '../../../domain/services/product-domain.service';
import { HttpBrandAdapter } from '../../../infrastructure/adapters/http-brand.adapter';
import { HttpCategoryAdapter } from '../../../infrastructure/adapters/http-category.adapter';
import { HttpProductAdapter } from '../../../infrastructure/adapters/http-product.adapter';
import { CatalogView } from './catalog-view';

class IOStub {
  observe(): void {
    return;
  }
  unobserve(): void {
    return;
  }
  disconnect(): void {
    return;
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

const product: Product = {
  id: '1',
  brand: 'Clior',
  name: 'Producto 1',
  price: 10,
  rating: 4,
  reviews: 2,
  image: '/image.png',
  imageAlt: 'Imagen',
  category: 'Alimento',
};

const page: ProductPage = {
  items: [product],
  nextCursor: null,
  prevCursor: null,
  hasMore: false,
};

describe('CatalogView catalog status states', () => {
  let fixture: ComponentFixture<CatalogView>;
  let http: HttpTestingController;

  beforeAll(() => {
    vi.stubGlobal('IntersectionObserver', IOStub);
  });

  afterAll(() => vi.unstubAllGlobals());

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [CatalogView],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ProductDomainService,
        { provide: ProductRepositoryPort, useClass: HttpProductAdapter },
        { provide: BrandRepositoryPort, useClass: HttpBrandAdapter },
        { provide: CategoryRepositoryPort, useClass: HttpCategoryAdapter },
        { provide: ViewCategoriesUsecase, useClass: ViewCategoriesUseCase },
        { provide: ViewProductsUsecase, useClass: ViewProductsUseCase },
        { provide: ViewBrandsUsecase, useClass: ViewBrandsUseCase },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParams: {} }, queryParams: new BehaviorSubject({}), queryParamMap: new BehaviorSubject(convertToParamMap({})) },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CatalogView);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    TestBed.flushEffects();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function products() {
    return http.match((request) => request.url === '/api/products');
  }

  async function settle(): Promise<void> {
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    TestBed.flushEffects();
    fixture.detectChanges();
  }

  it('renders the skeleton while the first page is loading', () => {
    expect(fixture.nativeElement.querySelector('.catalog-skeleton')).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('[aria-label="Cargando productos"]'),
    ).toBeTruthy();
  });

  it('shows the reloading message while a retry is in flight', async () => {
    products().forEach((request) =>
      request.flush('boom', { status: 500, statusText: 'Server Error' }),
    );
    await settle();

    const retry = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Reintentar')) as HTMLButtonElement;
    retry.click();
    await settle();

    expect(fixture.nativeElement.textContent).toContain('Actualizando productos…');
    products().forEach((request) => request.flush(page));
    await settle();
    expect(fixture.nativeElement.textContent).not.toContain('Actualizando productos…');
  });

  it('shows the error with Reintentar and reloads the resource on click', async () => {
    products().forEach((request) =>
      request.flush('boom', { status: 500, statusText: 'Server Error' }),
    );
    await settle();

    expect(fixture.nativeElement.textContent).toContain('No pudimos cargar el catálogo');
    const retry = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Reintentar')) as HTMLButtonElement;
    expect(retry).toBeTruthy();

    retry.click();
    await settle();

    const retried = products();
    expect(retried).toHaveLength(1);
    retried[0].flush(page);
    await settle();

    expect(fixture.nativeElement.textContent).not.toContain('No pudimos cargar');
  });
});
