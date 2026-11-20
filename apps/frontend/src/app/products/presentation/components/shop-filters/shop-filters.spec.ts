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
  readonly setFilters = vi.fn((filters: { search: string; sort: string; brand: string | null; category: string | null }) => {
    this.sortTerm.set(filters.sort || null);
    this.brandFilter.set(filters.brand);
    this.categoryFilter.set(filters.category);
  });
  readonly setSearch = vi.fn();
  readonly setSort = vi.fn();
  readonly setBrand = vi.fn();
  readonly setCategory = vi.fn();
  readonly resetFilters = vi.fn(() => {
    this.brandFilter.set(null);
    this.categoryFilter.set(null);
    this.sortTerm.set(null);
  });
}

describe('ShopFilters search reporting', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ShopFilters],
      providers: [{ provide: CatalogResource, useValue: new FakeCatalog() }],
    });
  });

  it('reports every search value to the catalog and keeps the last one', () => {
    const fixture = TestBed.createComponent(ShopFilters);
    fixture.detectChanges();
    const catalog = TestBed.inject(CatalogResource) as unknown as FakeCatalog;
    catalog.setFilters.mockClear();
    catalog.setSearch.mockClear();
    const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;

    for (const value of ['C', 'Cl', 'Clior']) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    }

    expect(catalog.setFilters).toHaveBeenCalledTimes(3);
    expect(catalog.setFilters).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'Clior' }));
  });
});


describe('ShopFilters: no inert filter groups', () => {
  it('every rendered filter checkbox changes the catalog', async () => {
    TestBed.resetTestingModule();
    class FakeCatalog {
      readonly brandOptions = signal([{ id: 'b1', name: 'Acme' }]);
      readonly categoryOptions = signal([{ id: 'c1', name: 'Cachorros' }]);
      readonly brandFilter = signal<string | null>(null);
      readonly categoryFilter = signal<string | null>(null);
      readonly sortTerm = signal<string | null>(null);
      readonly setFilters = vi.fn((filters: { search: string; sort: string; brand: string | null; category: string | null }) => {
    this.sortTerm.set(filters.sort || null);
    this.brandFilter.set(filters.brand);
    this.categoryFilter.set(filters.category);
  });
  readonly setSearch = vi.fn();
      readonly setSort = vi.fn();
      readonly setBrand = vi.fn();
      readonly setCategory = vi.fn();
      readonly resetFilters = vi.fn();
    }
    TestBed.configureTestingModule({
      imports: [ShopFilters],
      providers: [{ provide: CatalogResource, useValue: new FakeCatalog() }],
    });
    const fixture = TestBed.createComponent(ShopFilters);
    fixture.detectChanges();
    const catalog = TestBed.inject(CatalogResource) as unknown as FakeCatalog;
    const mutators = ['setFilters', 'setSearch', 'setSort', 'setBrand', 'setCategory', 'resetFilters'] as const;
    const groups = Array.from(fixture.nativeElement.querySelectorAll('details.filter-item')) as HTMLElement[];
    expect(groups.length).toBeGreaterThan(0);
    const inert: string[] = [];
    for (const group of groups) {
      const title = (group.querySelector('summary')?.textContent ?? '').trim();
      const checkbox = group.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
      if (!checkbox) continue;
      mutators.forEach((m) => catalog[m].mockClear());
      checkbox.click();
      fixture.detectChanges();
      if (!mutators.some((m) => catalog[m].mock.calls.length > 0)) inert.push(title);
    }
    expect(inert, `inert filter groups: ${inert.join(', ')}`).toEqual([]);
  });
});


describe('ShopFilters clear resets every filter', () => {
  it('clears search, sort, brand and category back to defaults', async () => {
    const catalog = new FakeCatalog();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ShopFilters],
      providers: [{ provide: CatalogResource, useValue: catalog }],
    });
    const fixture = TestBed.createComponent(ShopFilters);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'croquetas';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('select[aria-label="Ordenar productos"]') as HTMLSelectElement;
    select.value = 'price_asc';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    catalog.setFilters.mockClear();
    catalog.setBrand.mockClear();
    catalog.setCategory.mockClear();
    catalog.resetFilters.mockClear();

    const clear = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: unknown) =>
      (b as HTMLButtonElement).textContent?.includes('Borrar'),
    ) as HTMLButtonElement;
    clear.click();
    fixture.detectChanges();

    expect(catalog.setFilters).toHaveBeenCalledTimes(1);
    expect(catalog.setFilters).toHaveBeenCalledWith({ search: '', sort: '', brand: null, category: null });
    expect((input as HTMLInputElement).value).toBe('');
    expect((select as HTMLSelectElement).value).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Ordenar: Más vendidos');
  });
});
