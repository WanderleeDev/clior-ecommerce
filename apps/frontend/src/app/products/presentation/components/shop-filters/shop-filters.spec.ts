import { signal, type WritableSignal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { form, type FieldTree } from '@angular/forms/signals';
import {
  EMPTY_CATALOG_FILTERS,
  type CatalogFilterValues,
  type CatalogOption,
} from '../../data/catalog.models';
import { ShopFilters } from './shop-filters';

function mount(
  brands: CatalogOption[] = [],
  categories: CatalogOption[] = [],
): {
  fixture: ComponentFixture<ShopFilters>;
  model: WritableSignal<CatalogFilterValues>;
  filterForm: FieldTree<CatalogFilterValues>;
} {
  const model = signal<CatalogFilterValues>({ ...EMPTY_CATALOG_FILTERS });
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [ShopFilters] });
  const filterForm = TestBed.runInInjectionContext(() => form(model));
  const fixture = TestBed.createComponent(ShopFilters);
  fixture.componentRef.setInput('filterForm', filterForm);
  fixture.componentRef.setInput('brandOptions', brands);
  fixture.componentRef.setInput('categoryOptions', categories);
  fixture.detectChanges();
  return { fixture, model, filterForm };
}

describe('ShopFilters as a presentational component', () => {
  it('binds search through formField to the shared form without a CatalogResource provider', () => {
    const { fixture, filterForm } = mount();
    const input = fixture.nativeElement.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;

    input.value = 'Clior';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(filterForm().value().search).toBe('Clior');
  });

  it('writes the selected sort into the shared form', () => {
    const { fixture, filterForm } = mount();
    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Ordenar productos"]',
    ) as HTMLSelectElement;

    select.value = 'price_desc';
    select.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(filterForm().value().sort).toBe('price_desc');
    expect(fixture.nativeElement.textContent).toContain('Ordenar: Mayor precio');
  });

  it('renders option inputs and toggles brand and category in the shared form', () => {
    const { fixture, filterForm } = mount(
      [{ id: 'b1', name: 'Bark' }],
      [{ id: 'c1', name: 'Snacks' }],
    );
    const groups = Array.from(
      fixture.nativeElement.querySelectorAll('details.filter-item'),
    ) as HTMLElement[];
    const text = fixture.nativeElement.textContent ?? '';

    expect(text).toContain('Bark');
    expect(text).toContain('Snacks');

    for (const group of groups) {
      const checkbox = group.querySelector(
        'input[type="checkbox"]',
      ) as HTMLInputElement;
      checkbox.click();
      fixture.detectChanges();
    }

    expect(filterForm().value().brand).toBe('Bark');
    expect(filterForm().value().category).toBe('Snacks');
  });

  it('clears the whole shared form with the Borrar button', () => {
    const { fixture, filterForm } = mount();
    const input = fixture.nativeElement.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    input.value = 'croquetas';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Ordenar productos"]',
    ) as HTMLSelectElement;
    select.value = 'price_asc';
    select.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const clear = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Borrar')) as HTMLButtonElement;
    clear.click();
    fixture.detectChanges();

    expect(filterForm().value()).toEqual(EMPTY_CATALOG_FILTERS);
    expect(input.value).toBe('');
    expect(select.value).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Ordenar: Más vendidos');
  });
});
