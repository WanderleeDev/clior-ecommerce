import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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

  private readonly filterModel = signal({
    search: '',
    sort: '',
    brand: null as string | null,
    category: null as string | null,
  });
  protected readonly filterForm = form(this.filterModel);

  protected readonly groups = computed<FilterGroup[]>(() => [
    {
      title: 'Marca',
      options: this.catalog.brandOptions().map((option) => option.name),
      selected: this.filterModel().brand,
    },
    {
      title: 'Categoría',
      options: this.catalog.categoryOptions().map((option) => option.name),
      selected: this.filterModel().category,
    },
  ]);

  protected readonly sortLabel = computed(() => {
    const sort = this.filterModel().sort;
    const labels: Record<string, string> = {
      price_asc: 'Menor precio',
      price_desc: 'Mayor precio',
    };
    return sort ? labels[sort] ?? 'Más vendidos' : 'Más vendidos';
  });

  protected onSearch(event: Event): void {
    const search = (event.target as HTMLInputElement).value;
    this.filterModel.update((value) => ({ ...value, search }));
    this.apply();
  }

  protected onSort(event: Event): void {
    const sort = (event.target as HTMLSelectElement).value;
    this.filterModel.update((value) => ({ ...value, sort }));
    this.apply();
  }

  protected toggle(group: FilterGroup, option: string): void {
    const field = group.title === 'Marca' ? 'brand' : 'category';
    this.filterModel.update((value) => ({
      ...value,
      [field]: value[field] === option ? null : option,
    }));
    this.apply();
  }

  protected clear(): void {
    this.filterModel.set({ search: '', sort: '', brand: null, category: null });
    this.apply();
  }

  private apply(): void {
    this.catalog.setFilters(this.filterModel());
  }
}
