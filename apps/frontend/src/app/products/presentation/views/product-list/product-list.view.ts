import { ScrollingModule, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { ProductCard } from '../../components/product-card/product-card';
import { ShopFilters } from '../../components/shop-filters/shop-filters';
import type { Product } from '../../../domain/models/product.model';
import {
  CATALOG_COLUMNS,
  CATALOG_ROW_HEIGHT,
  CatalogResource,
} from '../../services/catalog.resource';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [ScrollingModule, ShopFilters, ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .catalog-viewport {
      scroll-behavior: auto;
    }
    .catalog-row {
      transition: opacity 180ms ease;
    }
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
          <app-shop-filters />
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

          @if (catalog.error()) {
            <div class="rounded-2xl border border-line bg-surface p-8 text-center" role="alert">
              <p class="font-display text-xl font-bold">No pudimos cargar el catálogo</p>
              <p class="mt-2 text-muted">Inténtalo de nuevo más tarde.</p>
            </div>
          }

          @if (catalog.loading() && catalog.items().length === 0) {
            <p class="mb-4 text-muted" role="status">Cargando productos…</p>
          }

          <cdk-virtual-scroll-viewport
            class="catalog-viewport w-full"
            style="height: 640px"
            [itemSize]="rowHeight"
          >
            <div
              *cdkVirtualFor="let row of rows(); trackBy: trackRow"
              [style.height.px]="rowHeight"
              class="catalog-row grid grid-cols-4 gap-5 px-1 py-2"
            >
              @for (product of row; track product.id) {
                <app-product-card [product]="product" />
              }
            </div>
          </cdk-virtual-scroll-viewport>

          <div #sentinel class="h-px" aria-hidden="true"></div>

          <div class="mt-4 flex justify-center">
            <button
              type="button"
              (click)="catalog.loadMore()"
              [disabled]="!catalog.hasMore() || catalog.loading()"
              class="inline-flex items-center justify-center rounded-full border border-line px-6 py-2.5 text-sm font-bold transition-colors motion-reduce:transition-none hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cargar más
            </button>
          </div>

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
  protected readonly rowHeight = CATALOG_ROW_HEIGHT;

  private readonly viewport = viewChild.required(CdkVirtualScrollViewport);
  private readonly sentinel = viewChild.required<ElementRef<HTMLElement>>('sentinel');
  private readonly destroyRef = inject(DestroyRef);

  readonly brandFromUrl = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get('marca'))),
    { initialValue: null as string | null },
  );

  readonly visibleItems = computed(() => {
    const brand = this.catalog.brandFilter()?.toLowerCase();
    const items = this.catalog.items();
    return brand ? items.filter((item) => item.brand.toLowerCase() === brand) : items;
  });

  readonly rows = computed<Product[][]>(() => {
    const items = this.visibleItems();
    const rows: Product[][] = [];
    for (let index = 0; index < items.length; index += CATALOG_COLUMNS) {
      rows.push(items.slice(index, index + CATALOG_COLUMNS));
    }
    return rows;
  });

  constructor() {
    effect(() => this.catalog.setBrand(this.brandFromUrl()));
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
    return row[0]?.id ?? '';
  }

  private tryLoadMore(scroller: HTMLElement): void {
    const remaining = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
    if (remaining <= 400) this.catalog.loadMore();
  }
}
