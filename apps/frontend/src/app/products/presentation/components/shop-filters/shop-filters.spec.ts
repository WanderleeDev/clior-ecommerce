import { signal, type WritableSignal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import type { CatalogOption } from '../../data/catalog.models';
import { ShopFilters } from './shop-filters';

function mount(
  brands: CatalogOption[] = [],
  categories: CatalogOption[] = [],
): {
  fixture: ComponentFixture<ShopFilters>;
  brand: WritableSignal<string[]>;
  category: WritableSignal<string[]>;
  sort: WritableSignal<string>;
  q: WritableSignal<string>;
} {
  const brand = signal<string[]>([]);
  const category = signal<string[]>([]);
  const sort = signal('');
  const q = signal('');
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [ShopFilters] });
  const fixture = TestBed.createComponent(ShopFilters);
  fixture.componentRef.setInput('brand', brand);
  fixture.componentRef.setInput('category', category);
  fixture.componentRef.setInput('sort', sort);
  fixture.componentRef.setInput('q', q);
  fixture.componentRef.setInput('brandOptions', brands);
  fixture.componentRef.setInput('categoryOptions', categories);
  fixture.detectChanges();
  return { fixture, brand, category, sort, q };
}

function checkboxFor(
  fixture: ComponentFixture<ShopFilters>,
  title: string,
  option: string,
): HTMLInputElement {
  const groups = Array.from(
    fixture.nativeElement.querySelectorAll('details.filter-item'),
  ) as HTMLElement[];
  const group = groups.find(
    (candidate) => candidate.querySelector('summary')?.textContent?.trim() === title,
  )!;
  const label = Array.from(group.querySelectorAll('label')).find(
    (candidate) => candidate.textContent?.trim() === option,
  )!;
  return label.querySelector('input[type="checkbox"]') as HTMLInputElement;
}

describe('ShopFilters as a presentational component', () => {
  it('renders the Clior shortcut as a prominent, keyboard-visible action', () => {
    const { fixture } = mount([{ id: 'b1', name: 'Clior' }]);
    const button = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((candidate) => candidate.textContent?.includes('Clior'))!;

    expect(button.classList.contains('bg-accent')).toBe(true);
    expect(button.classList.contains('text-accent-ink')).toBe(true);
    expect(button.classList.contains('cta-feedback')).toBe(true);
  });

  it('offers a direct Clior link that replaces the selection with the house brand', () => {
    const { fixture, brand } = mount([
      { id: 'b1', name: 'Clior' },
      { id: 'b2', name: 'Bark' },
    ]);
    brand.set(['Bark']);
    fixture.detectChanges();
    const link = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Ver productos Clior'));

    expect(link).toBeTruthy();
    link!.click();
    fixture.detectChanges();

    expect(brand()).toEqual(['Clior']);
  });

  it('hides the Clior link when the house brand is not among the options', () => {
    const { fixture } = mount([{ id: 'b2', name: 'Bark' }]);
    expect(fixture.nativeElement.textContent).not.toContain('Ver productos Clior');
  });

  it('writes search into the q signal from the URL', () => {
    const { fixture, q } = mount();
    const input = fixture.nativeElement.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;

    input.value = 'Clior';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(q()).toBe('Clior');
  });

  it('writes the selected sort into the sort signal', () => {
    const { fixture, sort } = mount();
    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Ordenar productos"]',
    ) as HTMLSelectElement;

    select.value = 'price_desc';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(sort()).toBe('price_desc');
    expect(fixture.nativeElement.textContent).toContain('Ordenar: Mayor precio');
  });

  it('renders option inputs and toggles brand and category signals into arrays', () => {
    const { fixture, brand, category } = mount(
      [{ id: 'b1', name: 'Bark' }],
      [{ id: 'c1', name: 'Snacks' }],
    );
    const text = fixture.nativeElement.textContent ?? '';

    expect(text).toContain('Bark');
    expect(text).toContain('Snacks');

    checkboxFor(fixture, 'Marca', 'Bark').click();
    checkboxFor(fixture, 'Categoría', 'Snacks').click();
    fixture.detectChanges();

    expect(brand()).toEqual(['Bark']);
    expect(category()).toEqual(['Snacks']);
  });

  it('adds a second brand without dropping the first one', () => {
    const { fixture, brand } = mount([
      { id: 'b1', name: 'Clior' },
      { id: 'b2', name: 'Bark' },
    ]);

    checkboxFor(fixture, 'Marca', 'Clior').click();
    checkboxFor(fixture, 'Marca', 'Bark').click();
    fixture.detectChanges();

    expect(brand()).toEqual(['Clior', 'Bark']);
  });

  it('toggling a selected value removes only that value', () => {
    const { fixture, brand } = mount([
      { id: 'b1', name: 'Clior' },
      { id: 'b2', name: 'Bark' },
    ]);
    brand.set(['Clior', 'Bark']);
    fixture.detectChanges();

    checkboxFor(fixture, 'Marca', 'Clior').click();
    fixture.detectChanges();

    expect(brand()).toEqual(['Bark']);
  });

  it('checks only the boxes whose value is in the selected array', () => {
    const { fixture, brand } = mount([
      { id: 'b1', name: 'Clior' },
      { id: 'b2', name: 'Bark' },
    ]);

    brand.set(['Bark']);
    fixture.detectChanges();
    expect(checkboxFor(fixture, 'Marca', 'Bark').checked).toBe(true);
    expect(checkboxFor(fixture, 'Marca', 'Clior').checked).toBe(false);

    brand.set(['Bark', 'Clior']);
    fixture.detectChanges();
    expect(checkboxFor(fixture, 'Marca', 'Clior').checked).toBe(true);
  });

  it('emits clear with the Borrar button so the owner can push a URL reset', () => {
    const { fixture } = mount();
    let emits = 0;
    fixture.componentInstance.clear.subscribe(() => emits++);

    const clear = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Borrar')) as HTMLButtonElement;
    clear.click();
    fixture.detectChanges();

    expect(emits).toBe(1);
  });
});
