import { ChangeDetectionStrategy, Component, computed, input, output, type WritableSignal } from '@angular/core';
import { NgxIconify } from 'ngx-iconify-stack';
import type { CatalogOption } from '../../data/catalog.models';

interface FilterGroup {
  title: string;
  options: string[];
  selected: string[];
}

@Component({
  selector: 'app-shop-filters',
  standalone: true,
  imports: [NgxIconify],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-filters.html',
  styleUrl: './shop-filters.css',
})
export class ShopFilters {
  readonly brand = input.required<WritableSignal<string[]>>();
  readonly category = input.required<WritableSignal<string[]>>();
  readonly sort = input.required<WritableSignal<string>>();
  readonly q = input.required<WritableSignal<string>>();
  readonly brandOptions = input<CatalogOption[]>([]);
  readonly categoryOptions = input<CatalogOption[]>([]);
  readonly clear = output<void>();

  protected readonly groups = computed<FilterGroup[]>(() => [
    {
      title: 'Marca',
      options: this.brandOptions().map((option) => option.name),
      selected: this.brand()(),
    },
    {
      title: 'Categoría',
      options: this.categoryOptions().map((option) => option.name),
      selected: this.category()(),
    },
  ]);

  protected readonly houseBrand = computed(
    () => this.brandOptions().find((option) => option.name.toLowerCase() === 'clior')?.name ?? null,
  );

  protected selectHouseBrand(): void {
    const name = this.houseBrand();
    if (name) this.brand().set([name]);
  }

  protected readonly sortLabel = computed(() => {
    const sort = this.sort()();
    const labels: Record<string, string> = {
      price_asc: 'Menor precio',
      price_desc: 'Mayor precio',
    };
    return sort ? labels[sort] ?? 'Más vendidos' : 'Más vendidos';
  });

  protected toggle(group: FilterGroup, option: string): void {
    const field = group.title === 'Marca' ? this.brand() : this.category();
    field.update((current) =>
      current.includes(option)
        ? current.filter((value) => value !== option)
        : [...current, option],
    );
  }

  protected onSort(event: Event): void {
    this.sort().set((event.target as HTMLSelectElement).value);
  }

  protected onSearch(event: Event): void {
    this.q().set((event.target as HTMLInputElement).value);
  }

  protected reset(): void {
    this.clear.emit();
  }
}
