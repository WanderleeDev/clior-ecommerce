import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgxIconify } from 'ngx-iconify-stack';
import { AuthStore } from '../auth/presentation/state/auth.store';
import { CartStore } from '../cart/state/cart.store';
import { ThemeSelect } from './theme-select';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgxIconify, ThemeSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <nav
        class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 rounded-full border border-line bg-background/80 px-4 shadow-lg backdrop-blur-xl sm:px-6"
        aria-label="Navegación principal"
      >
        <a routerLink="/" class="flex shrink-0 items-center">
          <img
            src="logo-mini.webp"
            alt="Clior Pets"
            width="200"
            height="133"
            class="h-14 w-auto dark:brightness-0 dark:invert"
            fetchpriority="high"
          />
        </a>
        <div class="hidden items-center gap-6 text-sm lg:flex">
          <a routerLink="/catalogo" routerLinkActive="text-accent font-bold" class="hover:text-accent">Tienda +</a>
          <a routerLink="/marcas" routerLinkActive="text-accent font-bold" class="hover:text-accent">Marcas</a>
          <a routerLink="/blog" routerLinkActive="text-accent font-bold" class="hover:text-accent">Blog +</a>
          <a routerLink="/ayuda" routerLinkActive="text-accent font-bold" class="hover:text-accent">Ayuda</a>
          <a routerLink="/contacto" routerLinkActive="text-accent font-bold" class="hover:text-accent">Contáctanos +</a>
        </div>
        <div class="flex items-center gap-2 sm:gap-3">
          <a
            routerLink="/carrito"
            [attr.aria-label]="'Ver carrito, ' + cart.count() + ' productos'"
            class="relative flex h-10 w-10 items-center justify-center rounded-full border border-line text-foreground hover:border-accent"
          >
            <ngx-iconify icon="noto:shopping-cart" [size]="22" />
            @if (cart.count() > 0) {
              <span
                class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-ink"
                aria-hidden="true"
              >
                {{ cart.count() > 99 ? '99+' : cart.count() }}
              </span>
            }
          </a>
          <a
            routerLink="/cuenta"
            [attr.aria-label]="isLoggedIn() ? 'Mi cuenta de ' + firstName() : 'Mi cuenta'"
            class="flex h-10 items-center justify-center gap-2 rounded-full border border-line px-3 text-foreground hover:border-accent"
          >
            <ngx-iconify icon="lucide:user" [size]="20" />
            @if (isLoggedIn()) {
              <span class="hidden max-w-28 truncate text-sm font-medium sm:inline">{{ firstName() }}</span>
            }
          </a>
          <app-theme-select />
          <a
            routerLink="/catalogo"
            class="cta-feedback hidden items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-accent-ink sm:inline-flex"
          >
            <span>Comprar ahora</span>
            <ngx-iconify icon="lucide:arrow-right" [size]="18" />
          </a>
          <button
            type="button"
            (click)="toggle()"
            [attr.aria-expanded]="open()"
            aria-label="Abrir menú"
            class="flex h-10 w-10 items-center justify-center rounded-full border border-line text-foreground hover:border-accent lg:hidden"
          >
            <ngx-iconify
              [icon]="open() ? 'lucide:x' : 'lucide:menu'"
              [size]="20"
            />
          </button>
        </div>
      </nav>
      @if (open()) {
        <div
          class="mx-auto mt-2 max-w-7xl rounded-3xl border border-line bg-background/95 p-4 shadow-xl backdrop-blur-xl lg:hidden"
        >
          <div class="grid gap-1 text-sm">
            <a
              routerLink="/catalogo"
              routerLinkActive="bg-surface text-accent font-bold"
              (click)="close()"
              class="rounded-2xl px-4 py-3 hover:bg-surface"
              >Tienda +</a
            >
            <a
              routerLink="/marcas"
              routerLinkActive="bg-surface text-accent font-bold"
              (click)="close()"
              class="rounded-2xl px-4 py-3 hover:bg-surface"
              >Marcas</a
            >
            <a
              routerLink="/blog"
              routerLinkActive="bg-surface text-accent font-bold"
              (click)="close()"
              class="rounded-2xl px-4 py-3 hover:bg-surface"
              >Blog +</a
            >
            <a
              routerLink="/ayuda"
              routerLinkActive="bg-surface text-accent font-bold"
              (click)="close()"
              class="rounded-2xl px-4 py-3 hover:bg-surface"
              >Ayuda</a
            >
            <a
              routerLink="/contacto"
              routerLinkActive="bg-surface text-accent font-bold"
              (click)="close()"
              class="rounded-2xl px-4 py-3 hover:bg-surface"
              >Contáctanos +</a
            >
            <a
              routerLink="/catalogo"
              (click)="close()"
              class="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-bold uppercase tracking-wide text-accent-ink"
            >
              <span>Comprar ahora</span>
              <ngx-iconify icon="lucide:arrow-right" [size]="18" />
            </a>
          </div>
        </div>
      }
    </header>
  `,
})
export class Navbar {
  private readonly store = inject(AuthStore);
  private readonly cart = inject(CartStore);

  protected readonly open = signal(false);
  protected readonly isLoggedIn = this.store.isLoggedIn;
  protected readonly firstName = computed(() => this.store.current()?.name.split(' ')[0] ?? '');

  protected toggle(): void {
    this.open.update((v) => !v);
  }

  protected close(): void {
    this.open.set(false);
  }
}
