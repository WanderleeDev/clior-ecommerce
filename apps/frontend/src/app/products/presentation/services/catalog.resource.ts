import { httpResource } from '@angular/common/http';
import { isPlatformServer } from '@angular/common';
import {
  computed,
  effect,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import type { Product } from '../../domain/models/product.model';
import {
  EMPTY_FILTERS,
  type CatalogFilters,
  type CatalogOption,
  type ProductPage,
} from '../data/catalog.models';

export const CATALOG_PAGE_SIZE = 24;
export const CATALOG_ROW_HEIGHT = 480;
export const CATALOG_COLUMNS = 4;

@Injectable({ providedIn: 'root' })
export class CatalogResource {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly filters = signal<CatalogFilters>({ ...EMPTY_FILTERS });
  private readonly cursor = signal<string | null>(null);
  private readonly appending = signal(false);
  private readonly loadingMore = signal(false);

  readonly items = signal<Product[]>([]);
  readonly nextCursor = signal<string | null>(null);
  readonly hasMore = signal(false);

  readonly page = httpResource<ProductPage>(() => {
    if (isPlatformServer(this.platformId)) return undefined;
    const filters = this.filters();
    const params: Record<string, string> = { limit: String(CATALOG_PAGE_SIZE) };
    const cursor = this.cursor();
    if (cursor) params['cursor'] = cursor;
    if (filters.brand) {
      const brandId = this.brandOptions().find(
        (option) => option.name.toLowerCase() === filters.brand?.toLowerCase(),
      )?.id;
      if (brandId) params['brandId'] = brandId;
    }
    if (filters.category) {
      const categoryId = this.categoryOptions().find(
        (option) => option.name.toLowerCase() === filters.category?.toLowerCase(),
      )?.id;
      if (categoryId) params['categoryId'] = categoryId;
    }
    if (filters.search) params['search'] = filters.search;
    if (filters.sort) params['sort'] = filters.sort;
    if (filters.minPrice != null) params['minPrice'] = String(filters.minPrice);
    if (filters.maxPrice != null) params['maxPrice'] = String(filters.maxPrice);
    if (filters.inStock != null) params['inStock'] = String(filters.inStock);
    return { url: '/api/products', params };
  });

  readonly brands = httpResource<CatalogOption[]>(() =>
    isPlatformServer(this.platformId) ? undefined : '/api/brands',
  );

  readonly categories = httpResource<CatalogOption[]>(() =>
    isPlatformServer(this.platformId) ? undefined : '/api/categories',
  );

  readonly brandOptions = computed<CatalogOption[]>(() =>
    this.brands.hasValue() ? this.brands.value() : [],
  );
  readonly categoryOptions = computed<CatalogOption[]>(() =>
    this.categories.hasValue() ? this.categories.value() : [],
  );
  readonly loading = computed(() => this.page.isLoading());
  readonly error = computed(() => this.page.error());
  readonly brandFilter = computed(() => this.filters().brand);
  readonly categoryFilter = computed(() => this.filters().category);
  readonly searchTerm = computed(() => this.filters().search);
  readonly sortTerm = computed(() => this.filters().sort);

  constructor() {
    effect(() => {
      const resource = this.page;
      if (!resource.hasValue()) return;
      const page = resource.value();
      untracked(() => {
        if (this.appending()) {
          this.items.update((current) => [...current, ...page.items]);
          this.appending.set(false);
        } else {
          this.items.set(page.items);
        }
        this.loadingMore.set(false);
        this.nextCursor.set(page.nextCursor);
        this.hasMore.set(page.hasMore && page.nextCursor !== null);
      });
    });
  }

  setSearch(search: string): void {
    this.applyFilter({ search });
  }

  setSort(sort: string | null): void {
    this.applyFilter({ sort });
  }

  setBrand(brand: string | null): void {
    this.applyFilter({ brand });
  }

  setCategory(category: string | null): void {
    this.applyFilter({ category });
  }

  setPriceRange(minPrice: number | null, maxPrice: number | null): void {
    this.applyFilter({ minPrice, maxPrice });
  }

  setInStock(inStock: boolean | null): void {
    this.applyFilter({ inStock });
  }

  resetFilters(): void {
    this.applyFilter({ ...EMPTY_FILTERS });
  }

  loadMore(): void {
    const cursor = this.nextCursor();
    if (!cursor || !this.hasMore() || this.loadingMore()) return;
    this.loadingMore.set(true);
    this.appending.set(true);
    this.cursor.set(cursor);
  }

  private applyFilter(patch: Partial<CatalogFilters>): void {
    const current = this.filters();
    if (Object.keys(patch).every((key) => current[key as keyof CatalogFilters] === patch[key as keyof CatalogFilters])) {
      return;
    }
    this.filters.set({ ...current, ...patch });
    this.cursor.set(null);
    this.appending.set(false);
    this.loadingMore.set(false);
    this.items.set([]);
    this.nextCursor.set(null);
    this.hasMore.set(false);
  }
}
