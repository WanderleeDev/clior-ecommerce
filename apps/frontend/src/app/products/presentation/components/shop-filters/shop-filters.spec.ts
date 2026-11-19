import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ShopFilters } from './shop-filters';
import { CatalogResource } from '../../services/catalog.resource';

class FakeCatalog {
  readonly brandOptions = signal<Array<{ id: string; name: string }>>([]);
  readonly categoryOptions = signal<Array<{ id: string; name: string }>>([]);
  readonly brandFilter = signal<string | null>(null);
  readonly categoryFilter = signal<string | null>(null);
  readonly sortTerm = signal<string | null>(null);
  readonly setSearch = vi.fn();
  readonly setSort = vi.fn();
  readonly setBrand = vi.fn();
  readonly setCategory = vi.fn();
  readonly resetFilters = vi.fn();
}

describe('ShopFilters search debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ShopFilters],
      providers: [{ provide: CatalogResource, useValue: new FakeCatalog() }],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('delays setSearch until the debounce window elapses and sends only the last value', async () => {
    const fixture = TestBed.createComponent(ShopFilters);
    fixture.detectChanges();
    const catalog = TestBed.inject(CatalogResource) as unknown as FakeCatalog;
    catalog.setSearch.mockClear();
    const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;

    for (const value of ['C', 'Cl', 'Clior']) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    }
    expect(catalog.setSearch).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(300);
    fixture.detectChanges();
    expect(catalog.setSearch).toHaveBeenCalledTimes(1);
    expect(catalog.setSearch).toHaveBeenCalledWith('Clior');
  });
});
