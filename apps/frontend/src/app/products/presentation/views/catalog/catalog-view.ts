import { isPlatformServer } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  debounced,
  DestroyRef,
  ElementRef,
  inject,
  linkedSignal,
  output,
  PLATFORM_ID,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { linkedQueryParam } from 'ngxtension/linked-query-param';
import { Router } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { ProductCard } from '../../components/product-card/product-card';
import { ShopFilters } from '../../components/shop-filters/shop-filters';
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

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [ScrollingModule, ShopFilters, ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .catalog-wrap {
      position: relative;
    }
    .catalog-wrap::after {
      content: '';
      position: absolute;
      inset: auto 0 0;
      height: 96px;
      background: linear-gradient(to bottom, rgba(255, 255, 255, 0), var(--color-background, #fff) 72%);
      pointer-events: none;
      z-index: 2;
    }
    :host-context(.dark) .catalog-wrap::after,
    :host(.dark) .catalog-wrap::after {
      background: linear-gradient(to bottom, rgba(17, 24, 24, 0), var(--color-background, #111818) 72%);
    }
    .catalog-viewport {
      scroll-behavior: auto;
    }
    .catalog-row {
      column-gap: 20px;
      row-gap: 20px;
      padding-block: 10px;
      transition: opacity 180ms ease;
    }
    .catalog-row:first-child { padding-top: 0; }
    @media (max-width: 1023px) {
      .catalog-row { column-gap: 16px; row-gap: 16px; padding-block: 8px; }
    }
    @media (max-width: 639px) {
      .catalog-row { column-gap: 12px; row-gap: 12px; padding-block: 6px; }
    }
    .catalog-status { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; }
    .catalog-spinner { width: 18px; height: 18px; border: 2px solid var(--color-line, #ddd); border-top-color: var(--color-accent, #0a7); border-radius: 50%; animation: catalog-spin 700ms linear infinite; }
    @keyframes catalog-spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .catalog-spinner { animation-duration: 2s; } }
    .catalog-skeleton {
      position: absolute;
      inset: 0 0 auto 0;
      z-index: 3;
      background: var(--color-background, #fff);
      display: grid;
      grid-template-columns: repeat(var(--catalog-cols, 3), minmax(0, 1fr));
      gap: 20px;
      padding-block: 10px;
    }
    .catalog-skeleton:first-child { padding-top: 0; }
    .skeleton-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 12px;
      border: 1px solid var(--color-line, #ddd);
      border-radius: 16px;
      background: var(--color-surface, #fff);
    }
    .skeleton-block {
      border-radius: 8px;
      background: var(--color-line, #eee);
      animation: catalog-pulse 1.4s ease-in-out infinite;
    }
    .skeleton-image { aspect-ratio: 1; }
    .skeleton-line { height: 14px; }
    .skeleton-line.short { width: 60%; }
    @keyframes catalog-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
    @media (prefers-reduced-motion: reduce) { .skeleton-block { animation: none; } }
    @media (max-width: 1023px) { .catalog-skeleton { gap: 16px; } }
    @media (max-width: 639px) { .catalog-skeleton { gap: 12px; } }
    @media (prefers-reduced-motion: reduce) {
      .catalog-row {
        transition: none;
      }
    }
  `,
  templateUrl: './catalog-view.html',
})
export class CatalogView implements AfterViewInit {
  readonly catalog = inject(CatalogResource);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly router = inject(Router);

  protected readonly brand = linkedQueryParam<string[]>('marca', {
    parse: parseCatalogNames,
    stringify: stringifyCatalogNames,
  });
  protected readonly category = linkedQueryParam<string[]>('categoria', {
    parse: parseCatalogNames,
    stringify: stringifyCatalogNames,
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

  protected readonly brandLabel = computed(() => this.brand().join(', '));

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

  protected readonly skeletonRows = [0, 1];
  protected readonly skeletonCols = [0, 1, 2];

  private readonly viewport = viewChild.required(CdkVirtualScrollViewport);
  private readonly sentinel = viewChild.required<ElementRef<HTMLElement>>('sentinel');
  private readonly destroyRef = inject(DestroyRef);

  readonly rows = computed<Product[][]>(() => {
    const items = this.items();
    const rows: Product[][] = [];
    const columns = this.columns();
    for (let index = 0; index < items.length; index += columns) {
      rows.push(items.slice(index, index + columns));
    }
    return rows;
  });

  ngAfterViewInit(): void {
    const scroller = this.viewport().getElementRef().nativeElement;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) this.tryLoadMore(scroller);
      },
      { root: null, rootMargin: '200px' },
    );
    observer.observe(this.sentinel().nativeElement);

    const onScrollEnd = () => this.tryLoadMore(scroller);
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(fallbackTimer);
      fallbackTimer = setTimeout(onScrollEnd, 120);
    };
    if ('onscrollend' in window) {
      scroller.addEventListener('scrollend', onScrollEnd);
    } else {
      scroller.addEventListener('scroll', onScroll);
    }

    this.destroyRef.onDestroy(() => {
      observer.disconnect();
      scroller.removeEventListener('scrollend', onScrollEnd);
      scroller.removeEventListener('scroll', onScroll);
      clearTimeout(fallbackTimer);
    });
  }

  protected trackRow(_: number, row: Product[]): string {
    return row.map((product) => product.id).join('|');
  }

  protected loadMore(): void {
    const cursor = this.nextCursor();
    if (!cursor || !this.hasMore() || this.page.isLoading()) return;
    this.cursor.set(cursor);
  }

  private tryLoadMore(scroller: HTMLElement): void {
    const remaining = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    if (remaining <= 400) this.loadMore();
  }
}
