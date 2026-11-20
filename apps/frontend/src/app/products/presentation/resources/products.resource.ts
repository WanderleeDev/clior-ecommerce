import { isPlatformServer } from '@angular/common';
import {
  computed,
  debounced,
  inject,
  Injectable,
  linkedSignal,
  PLATFORM_ID,
  resource,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Product } from '../../domain/models/product.model';
import { ViewProductsUsecase } from '../../domain/ports/in/view-products.usecase';
import type {
  ProductListQuery,
  ProductPage,
} from '../../domain/ports/out/product-repository.port';
import {
  CATALOG_PAGE_SIZE,
  type CatalogFilters,
  EMPTY_FILTERS,
} from '../data/catalog.models';
import { BrandsResource } from './brands.resource';
import { CategoriesResource } from './categories.resource';

export { CATALOG_PAGE_SIZE } from '../data/catalog.models';


interface LoadedPage {
  page: ProductPage;
  append: boolean;
}

type NonSearchFilters = Omit<CatalogFilters, 'search'>;

@Injectable({ providedIn: 'root' })
export class ProductsResource {
  private readonly usecase = inject(ViewProductsUsecase);
  private readonly brands = inject(BrandsResource);
  private readonly categories = inject(CategoriesResource);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly filters = signal<NonSearchFilters>(withoutSearch(EMPTY_FILTERS));
  private readonly search = signal('');
  private readonly debouncedSearch = debounced(this.search, 300);
  private readonly cursor = linkedSignal({
    source: () => ({ filters: this.filters(), search: this.debouncedSearch.value() }),
    computation: (): string | null => null,
  });

  readonly page = resource<LoadedPage, ProductListQuery | undefined>({
    params: () => {
      if (isPlatformServer(this.platformId)) return undefined;
      const filters = this.filters();
      const query: ProductListQuery = {
        limit: CATALOG_PAGE_SIZE,
        sort: (filters.sort as ProductListQuery['sort']) ?? 'newest',
      };
      if (filters.brand) {
        const brandId = this.brands.options().find(
          (option) => option.name.toLowerCase() === filters.brand?.toLowerCase(),
        )?.id;
        if (brandId) query.brandId = brandId;
      }
      if (filters.category) {
        const categoryId = this.categories.options().find(
          (option) => option.name.toLowerCase() === filters.category?.toLowerCase(),
        )?.id;
        if (categoryId) query.categoryId = categoryId;
      }
      const search = this.debouncedSearch.value();
      if (search) query.search = search;
      if (filters.minPrice != null) query.minPrice = filters.minPrice;
      if (filters.maxPrice != null) query.maxPrice = filters.maxPrice;
      if (filters.inStock != null) query.inStock = filters.inStock;
      const cursor = this.cursor();
      if (cursor) query.cursor = cursor;
      return query;
    },
    loader: async ({ params }) => {
      if (!params) return { page: emptyPage(), append: false };
      const page = await firstValueFrom(this.usecase.list(params));
      return { page, append: params.cursor !== undefined };
    },
  });

  readonly items = linkedSignal<LoadedPage | undefined, Product[]>({
    source: () => (this.page.hasValue() ? this.page.value() : undefined),
    computation: (loaded, previous) => {
      if (!loaded) return previous?.value ?? [];
      return loaded.append
        ? [...(previous?.value ?? []), ...loaded.page.items]
        : loaded.page.items;
    },
  });

  reload(): void {
    this.page.reload();
  }

  readonly nextCursor = computed(() =>
    this.page.hasValue() ? this.page.value().page.nextCursor : null,
  );

  readonly hasMore = computed(() => {
    if (!this.page.hasValue()) return false;
    const { page } = this.page.value();
    return page.hasMore && page.nextCursor !== null;
  });

  readonly brandFilter = computed(() => this.filters().brand);
  readonly categoryFilter = computed(() => this.filters().category);
  readonly searchTerm = computed(() => this.search());
  readonly sortTerm = computed(() => this.filters().sort);

  setFilters(filters: { search: string; sort: string; brand: string | null; category: string | null }): void {
    this.search.set(filters.search);
    this.filters.set({
      ...withoutSearch(EMPTY_FILTERS),
      sort: filters.sort || null,
      brand: filters.brand,
      category: filters.category,
    });
  }

  setSearch(search: string): void {
    this.search.set(search);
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
    this.filters.set(withoutSearch(EMPTY_FILTERS));
    this.search.set('');
  }

  loadMore(): void {
    const cursor = this.nextCursor();
    if (!cursor || !this.hasMore() || this.page.isLoading()) return;
    this.cursor.set(cursor);
  }

  private applyFilter(patch: Partial<NonSearchFilters>): void {
    const current = this.filters();
    if (
      Object.keys(patch).every(
        (key) => current[key as keyof NonSearchFilters] === patch[key as keyof NonSearchFilters],
      )
    ) {
      return;
    }
    this.filters.set({ ...current, ...patch });
  }
}

function withoutSearch(filters: CatalogFilters): NonSearchFilters {
  return {
    sort: filters.sort,
    brand: filters.brand,
    category: filters.category,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    inStock: filters.inStock,
  };
}

function emptyPage(): ProductPage {
  return { items: [], nextCursor: null, prevCursor: null, hasMore: false };
}
