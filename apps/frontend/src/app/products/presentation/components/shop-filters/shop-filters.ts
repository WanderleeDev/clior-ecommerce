import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { NgxIconify } from 'ngx-iconify-stack';
import { CatalogResource } from '../../services/catalog.resource';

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
  private readonly catalog = inject(CatalogResource);

  private readonly searchModel = signal({ search: '' });
  protected readonly searchForm = form(this.searchModel);

  protected readonly groups = computed<FilterGroup[]>(() => [
    {
      title: 'Marca',
      options: this.catalog.brandOptions().map((option) => option.name),
      selected: this.catalog.brandFilter(),
    },
    {
      title: 'Categoría',
      options: this.catalog.categoryOptions().map((option) => option.name),
      selected: this.catalog.categoryFilter(),
    },
  ]);

  protected readonly sortLabel = computed(() => {
    const sort = this.catalog.sortTerm();
    const labels: Record<string, string> = {
      price_asc: 'Menor precio',
      price_desc: 'Mayor precio',
    };
    return sort ? labels[sort] ?? 'Más vendidos' : 'Más vendidos';
  });

  constructor() {
    effect(() => this.catalog.setSearch(this.searchModel().search));
  }

  protected onSort(event: Event): void {
    this.catalog.setSort((event.target as HTMLSelectElement).value || null);
  }

  protected toggle(group: FilterGroup, option: string): void {
    if (group.title === 'Marca') {
      this.catalog.setBrand(this.catalog.brandFilter() === option ? null : option);
    } else if (group.title === 'Categoría') {
      this.catalog.setCategory(this.catalog.categoryFilter() === option ? null : option);
    }
  }

  protected clear(): void {
    this.catalog.resetFilters();
  }
}
