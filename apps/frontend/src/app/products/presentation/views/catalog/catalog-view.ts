import { isPlatformServer } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { ScrollingModule } from '@angular/cdk/scrolling';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  debounced,
  inject,
  linkedSignal,
  output,
  PLATFORM_ID,
  resource,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { linkedQueryParam } from 'ngxtension/linked-query-param';
import { Router } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { ProductCard } from '../../components/product-card/product-card';
import { ProductSkeleton } from '../../components/product-skeleton/product-skeleton';
import { ShopFilters } from '../../components/shop-filters/shop-filters';
import { ObserveIntersection } from '../../../../shared/directives/observe-intersection';
import type { Product } from '../../../domain/models/product.model';
import type {
  ProductListQuery,
  ProductPage,
} from '../../../domain/ports/out/product-repository.port';
import { buildProductQuery, emptyProductPage } from '../../resources/products.resource';
import {
  CATALOG_COLUMNS,
  CATALOG_ROW_HEIGHT,
  CATALOG_COLUMNS_MOBILE,
  CATALOG_COLUMNS_TABLET,
  CatalogResource,
} from '../../services/catalog.resource';

interface LoadedPage {
  page: ProductPage;
  append: boolean;
}

const parseCatalogNames = (value: string | null): string[] =>
  value
    ? [...new Set(value.split(',').map((name) => name.trim()).filter(Boolean))]
    : [];

const stringifyCatalogNames = (names: string[]): string | null =>
  names.length ? names.join(',') : null;

// Signals compare with Object.is; without this, setting ['Clior'] again would
// create a new array and retrigger the resource even though nothing changed.
const sameCatalogNames = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((name, index) => name === b[index]);

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [ScrollingModule, ShopFilters, ProductCard, ProductSkeleton, ObserveIntersection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './catalog-view.css',
  templateUrl: './catalog-view.html',
})
export class CatalogView {
  readonly catalog = inject(CatalogResource);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly router = inject(Router);

  protected readonly brand = linkedQueryParam<string[]>('marca', {
    parse: parseCatalogNames,
    stringify: stringifyCatalogNames,
    equal: sameCatalogNames,
  });
  protected readonly category = linkedQueryParam<string[]>('categoria', {
    parse: parseCatalogNames,
    stringify: stringifyCatalogNames,
    equal: sameCatalogNames,
  });
  protected readonly sort = linkedQueryParam<string>('orden', {
    parse: (value) => (['price_asc', 'price_desc'].includes(value ?? '') ? value! : ''),
    stringify: (value) => value || null,
  });
  protected readonly q = linkedQueryParam<string>('q', {
    parse: (value) => value ?? '',
    stringify: (value) => value || null,
    replaceUrl: true,
  });
  private readonly debouncedQ = debounced(this.q, 300);
  private readonly search = computed(() =>
    this.debouncedQ.hasValue() ? this.debouncedQ.value() : this.q(),
  );

  protected resetFilters(): void {
    void this.router.navigate([], {
      queryParams: { marca: null, categoria: null, orden: null, q: null },
      queryParamsHandling: 'merge',
    });
  }

  private readonly cursor = linkedSignal({
    source: () => ({ brand: this.brand(), category: this.category(), sort: this.sort(), search: this.search() }),
    computation: (): string | null => null,
  });

  protected readonly page = resource<LoadedPage, ProductListQuery | undefined>({
    params: () => {
      if (isPlatformServer(this.platformId)) return undefined;
      return buildProductQuery({
        filters: {
          brands: this.brand(),
          categories: this.category(),
          sort: this.sort(),
          search: this.search(),
        },
        brands: this.catalog.brandOptions(),
        categories: this.catalog.categoryOptions(),
        cursor: this.cursor(),
      });
    },
    loader: async ({ params }) => {
      if (!params) return { page: emptyProductPage(), append: false };
      const page = await firstValueFrom(this.catalog.list(params));
      return { page, append: params.cursor !== undefined };
    },
  });

  protected readonly items = linkedSignal<LoadedPage | undefined, Product[]>({
    source: () => (this.page.hasValue() ? this.page.value() : undefined),
    computation: (loaded, previous) => {
      if (!loaded) return previous?.value ?? [];
      return loaded.append
        ? [...(previous?.value ?? []), ...loaded.page.items]
        : loaded.page.items;
    },
  });

  protected readonly nextCursor = computed(() =>
    this.page.hasValue() ? this.page.value().page.nextCursor : null,
  );

  protected readonly isEmpty = computed(
    () =>
      this.page.status() === 'resolved' &&
      this.page.hasValue() &&
      this.page.value().page.items.length === 0,
  );

  protected readonly hasMore = computed(() => {
    if (!this.page.hasValue()) return false;
    const { page } = this.page.value();
    return page.hasMore && page.nextCursor !== null;
  });

  protected readonly columns = toSignal(
    this.breakpoints
      .observe(['(max-width: 639px)', '(max-width: 1023px)'])
      .pipe(
        map((state) =>
          state.breakpoints['(max-width: 639px)']
            ? CATALOG_COLUMNS_MOBILE
            : state.breakpoints['(max-width: 1023px)']
              ? CATALOG_COLUMNS_TABLET
              : CATALOG_COLUMNS,
        ),
      ),
    { initialValue: CATALOG_COLUMNS },
  );

  protected readonly rowHeight = computed(() =>
    this.columns() === CATALOG_COLUMNS_MOBILE
      ? 560
      : this.columns() === CATALOG_COLUMNS_TABLET
        ? 530
        : CATALOG_ROW_HEIGHT,
  );


  readonly rows = computed<Product[][]>(() => {
    const items = this.items();
    const rows: Product[][] = [];
    const columns = this.columns();
    for (let index = 0; index < items.length; index += columns) {
      rows.push(items.slice(index, index + columns));
    }
    return rows;
  });

  protected onSentinelIntersect(isIntersecting: boolean): void {
    if (isIntersecting) this.loadMore();
  }

  protected trackRow(_: number, row: Product[]): string {
    return row.map((product) => product.id).join('|');
  }

  protected loadMore(): void {
    const cursor = this.nextCursor();
    if (!cursor || !this.hasMore() || this.page.isLoading()) return;
    this.cursor.set(cursor);
  }

}
