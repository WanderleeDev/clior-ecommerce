import { isPlatformServer } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  PLATFORM_ID,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { debounce, form } from '@angular/forms/signals';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { ProductCard } from '../../components/product-card/product-card';
import { ShopFilters } from '../../components/shop-filters/shop-filters';
import {
  type CatalogFilterValues,
  EMPTY_CATALOG_FILTERS,
} from '../../data/catalog.models';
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

@Component({
  selector: 'app-product-list',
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
  template: `
    <section class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div class="grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside
          aria-label="Filtros de productos"
          class="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto"
        >
          <app-shop-filters
            [filterForm]="filterForm"
            [brandOptions]="catalog.brandOptions()"
            [categoryOptions]="catalog.categoryOptions()"
          />
        </aside>

        <div>
          @if (brandFromUrl()) {
            <p class="mb-4 text-sm text-muted">
              Mostrando productos de
              <span class="font-bold text-foreground">{{ brandFromUrl() }}</span>
              ·
              <a href="/catalogo" class="text-accent hover:underline">Ver todo</a>
            </p>
          }

          <div class="catalog-wrap">
          @if (page.status() === 'loading') {
            <div class="catalog-skeleton" [style.--catalog-cols]="columns()" aria-busy="true" aria-label="Cargando productos">
              @for (n of skeletonRows; track n) {
                @for (c of skeletonCols; track c) {
                  <div class="skeleton-card">
                    <div class="skeleton-block skeleton-image"></div>
                    <div class="skeleton-block skeleton-line"></div>
                    <div class="skeleton-block skeleton-line short"></div>
                  </div>
                }
              }
            </div>
          }
          <cdk-virtual-scroll-viewport
            class="catalog-viewport w-full"
            style="height: 640px"
            [itemSize]="rowHeight()"
          >
            <div
              *cdkVirtualFor="let row of rows(); trackBy: trackRow"
              [style.height.px]="rowHeight()"
              [style.grid-template-columns]="'repeat(' + columns() + ', minmax(0, 1fr))'"
              class="catalog-row grid items-start px-1"
            >
              @for (product of row; track product.id) {
                <app-product-card [product]="product" />
              }
            </div>
          </cdk-virtual-scroll-viewport>
          </div>

          <div #sentinel class="h-px" aria-hidden="true"></div>

          @switch (page.status()) {
            @case ('idle') {
              <div class="catalog-status py-3 text-sm text-muted" role="status" aria-live="polite">
                <span>Sin resultados para mostrar.</span>
              </div>
            }
            @case ('error') {
              <div class="catalog-status py-3 text-sm text-red-500" role="alert">
                <span>No pudimos cargar el catálogo.</span>
                <button type="button" (click)="page.reload()" class="ml-2 font-bold underline">Reintentar</button>
              </div>
            }
            @case ('reloading') {
              <div class="catalog-status py-3 text-sm text-muted" role="status" aria-live="polite">
                <span class="catalog-spinner" aria-hidden="true"></span>
                <span>Actualizando productos…</span>
              </div>
            }
          }

          <div class="mt-12 rounded-3xl bg-brand-deep p-8 text-center text-white md:p-12">
            <h2 class="font-display text-2xl font-extrabold md:text-3xl">
              ¿Primera compra? Te regalamos el snack
            </h2>
            <p class="mx-auto mt-3 max-w-xl text-white/70">
              En pedidos desde S/ 99 el envío es gratis y sumas puntos Huella en
              cada compra.
            </p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class ProductListView implements AfterViewInit {
  readonly catalog = inject(CatalogResource);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly breakpoints = inject(BreakpointObserver);

  protected readonly filterModel = signal<CatalogFilterValues>({ ...EMPTY_CATALOG_FILTERS });
  protected readonly filterForm = form(this.filterModel, (schema) => {
    debounce(schema.search, 300);
  });

  private readonly cursor = linkedSignal({
    source: () => this.filterForm().value(),
    computation: (): string | null => null,
  });

  protected readonly page = resource<LoadedPage, ProductListQuery | undefined>({
    params: () => {
      if (isPlatformServer(this.platformId)) return undefined;
      return buildProductQuery({
        filters: this.filterForm().value(),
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

  readonly brandFromUrl = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get('marca'))),
    { initialValue: null as string | null },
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

  constructor() {
    effect(() => this.filterForm.brand().value.set(this.brandFromUrl()));
  }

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
