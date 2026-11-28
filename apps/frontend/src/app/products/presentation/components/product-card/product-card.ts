import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../../../cart/state/cart.store';
import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import type { Product } from '../../../domain/models/product.model';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  template: `
    <article
      class="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface"
    >
      <a [routerLink]="['/producto', product().id]" class="relative block aspect-square overflow-hidden bg-surface" [attr.aria-label]="'Ver ' + product().name">
        <img
          [src]="product().image"
          [alt]="product().imageAlt"
          loading="lazy"
          width="600"
          height="600"
          class="h-full w-full object-cover"
        />
        @if (product().badge) {
          <span
            class="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-ink"
          >
            {{ product().badge }}
          </span>
        }
      </a>
      <div class="flex flex-1 flex-col p-4">
        <p class="text-xs uppercase tracking-wide text-muted">
          {{ product().brand }}
        </p>
        <h3 class="mt-1 line-clamp-2 min-h-11 font-display text-base font-bold leading-snug">
          <a [routerLink]="['/producto', product().id]">{{ product().name }}</a>
        </h3>
        <p class="mt-1 h-5 text-sm text-muted" aria-live="polite">
          @if (product().rating > 0) {
            ★ {{ product().rating }} ({{ product().reviews }})
          }
        </p>
        <p class="mt-auto flex h-9 items-baseline gap-2 pt-2">
          <span class="font-display text-lg font-extrabold">{{
            product().price | currency: 'PEN' : 'S/ ' : '1.2-2'
          }}</span>
          @if (product().oldPrice) {
            <s class="text-sm text-muted">{{ product().oldPrice | currency: 'PEN' : 'S/ ' : '1.2-2' }}</s>
          }
        </p>
        <button
          type="button"
          (click)="addToCart()"
          class="cta-feedback mt-4 inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-2.5 text-sm font-bold capitalize tracking-widest text-accent-ink"
        >
          Comprar
        </button>
      </div>
    </article>
  `,
})
export class ProductCard {
  private readonly cart = inject(CartStore);
  readonly product = input.required<Product>();

  protected addToCart(): void {
    this.cart.add(this.product());
  }
}
