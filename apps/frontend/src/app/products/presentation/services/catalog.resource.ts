import { inject, Injectable } from '@angular/core';
import { BrandsResource } from '../resources/brands.resource';
import { CategoriesResource } from '../resources/categories.resource';
import { ProductsResource } from '../resources/products.resource';

export {
  CATALOG_COLUMNS,
  CATALOG_COLUMNS_MOBILE,
  CATALOG_COLUMNS_TABLET,
  CATALOG_GAP,
  CATALOG_PAGE_SIZE,
  CATALOG_ROW_HEIGHT,
} from '../data/catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogResource {
  private readonly products = inject(ProductsResource);
  private readonly brands = inject(BrandsResource);
  private readonly categories = inject(CategoriesResource);

  readonly items = this.products.items;
  readonly nextCursor = this.products.nextCursor;
  readonly hasMore = this.products.hasMore;
  readonly loading = this.products.page.isLoading;
  readonly error = this.products.page.error;
  readonly status = this.products.page.status;
  readonly brandOptions = this.brands.options;
  readonly categoryOptions = this.categories.options;
  readonly brandFilter = this.products.brandFilter;
  readonly categoryFilter = this.products.categoryFilter;
  readonly searchTerm = this.products.searchTerm;
  readonly sortTerm = this.products.sortTerm;

  reload(): void {
    this.products.reload();
  }

  setFilters(filters: { search: string; sort: string; brand: string | null; category: string | null }): void {
    this.products.setFilters(filters);
  }

  setSearch(search: string): void {
    this.products.setSearch(search);
  }

  setSort(sort: string | null): void {
    this.products.setSort(sort);
  }

  setBrand(brand: string | null): void {
    this.products.setBrand(brand);
  }

  setCategory(category: string | null): void {
    this.products.setCategory(category);
  }

  setPriceRange(minPrice: number | null, maxPrice: number | null): void {
    this.products.setPriceRange(minPrice, maxPrice);
  }

  setInStock(inStock: boolean | null): void {
    this.products.setInStock(inStock);
  }

  resetFilters(): void {
    this.products.resetFilters();
  }

  loadMore(): void {
    this.products.loadMore();
  }
}
