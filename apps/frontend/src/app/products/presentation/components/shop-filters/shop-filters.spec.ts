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
    catalog.setSearch.mockClear();
    const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;

    for (const value of ['C', 'Cl', 'Clior']) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    }

    expect(catalog.setSearch).toHaveBeenCalledTimes(3);
    expect(catalog.setSearch).toHaveBeenLastCalledWith('Clior');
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
    const mutators = ['setSearch', 'setSort', 'setBrand', 'setCategory', 'resetFilters'] as const;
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
