import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CatalogResource } from '../../services/catalog.resource';
import { ProductListView } from './product-list.view';

type Status = 'idle' | 'error' | 'loading' | 'reloading' | 'resolved' | 'local';

class FakeCatalog {
  readonly status = signal<Status>('resolved');
  readonly items = signal([]);
  readonly error = signal<unknown>(null);
  readonly loading = signal(false);
  readonly hasMore = signal(false);
  readonly nextCursor = signal<string | null>(null);
  readonly brandOptions = signal([]);
  readonly categoryOptions = signal([]);
  readonly brandFilter = signal<string | null>(null);
  readonly categoryFilter = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly sortTerm = signal<string | null>(null);
  readonly reload = vi.fn();
  readonly loadMore = vi.fn();
  readonly setSearch = vi.fn();
  readonly setSort = vi.fn();
  readonly setBrand = vi.fn();
  readonly setCategory = vi.fn();
  readonly setPriceRange = vi.fn();
  readonly setInStock = vi.fn();
  readonly resetFilters = vi.fn();
}

class IOStub {
  observe(): void { return; }
  unobserve(): void { return; }
  disconnect(): void { return; }
  takeRecords(): IntersectionObserverEntry[] { return []; }
}

describe('ProductListView resource status states', () => {
  beforeAll(() => { vi.stubGlobal('IntersectionObserver', IOStub); });
  afterAll(() => vi.unstubAllGlobals());
  it('shows loading, reloading, error and resolved states from status()', async () => {
    const catalog = new FakeCatalog();
    await TestBed.configureTestingModule({
      imports: [ProductListView],
      providers: [provideRouter([]), { provide: CatalogResource, useValue: catalog }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductListView);

    catalog.status.set('loading');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.catalog-skeleton')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[aria-label="Cargando productos"]')).toBeTruthy();

    catalog.status.set('reloading');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Actualizando productos…');

    catalog.status.set('error');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No pudimos cargar el catálogo');
    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const retry = Array.from(buttons).find((b) => b.textContent?.includes('Reintentar')) as HTMLButtonElement;
    retry.click();
    expect(catalog.reload).toHaveBeenCalledTimes(1);

    catalog.status.set('resolved');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.catalog-skeleton')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('No pudimos cargar');
  });
});
