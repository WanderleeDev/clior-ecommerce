import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { type FieldTree, FormField } from '@angular/forms/signals';
import { NgxIconify } from 'ngx-iconify-stack';
import {
  type CatalogFilterValues,
  type CatalogOption,
  EMPTY_CATALOG_FILTERS,
} from '../../data/catalog.models';

interface FilterGroup {
  title: string;
  options: string[];
  selected: string | null;
}

@Component({
  selector: 'app-shop-filters',
  standalone: true,
  imports: [FormField, NgxIconify],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-filters.html',
  styleUrl: './shop-filters.css',
})
export class ShopFilters {
  readonly filterForm = input.required<FieldTree<CatalogFilterValues>>();
  readonly brandOptions = input<CatalogOption[]>([]);
  readonly categoryOptions = input<CatalogOption[]>([]);

  protected readonly groups = computed<FilterGroup[]>(() => [
    {
      title: 'Marca',
      options: this.brandOptions().map((option) => option.name),
      selected: this.filterForm()().value().brand,
    },
    {
      title: 'Categoría',
      options: this.categoryOptions().map((option) => option.name),
      selected: this.filterForm()().value().category,
    },
  ]);

  protected readonly sortLabel = computed(() => {
    const sort = this.filterForm()().value().sort;
    const labels: Record<string, string> = {
      price_asc: 'Menor precio',
      price_desc: 'Mayor precio',
    };
    return sort ? labels[sort] ?? 'Más vendidos' : 'Más vendidos';
  });

  protected toggle(group: FilterGroup, option: string): void {
    const field =
      group.title === 'Marca' ? this.filterForm().brand() : this.filterForm().category();
    field.value.update((current) => (current === option ? null : option));
  }

  protected reset(): void {
    this.filterForm()().value.set({ ...EMPTY_CATALOG_FILTERS });
    this.filterForm()().reset();
  }
}
