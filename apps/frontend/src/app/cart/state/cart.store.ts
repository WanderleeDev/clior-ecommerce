import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import type { Product } from '../../products/domain/models/product.model';
import { Toaster } from '../../shared/notifications/toaster';

export interface CartLine {
  product: Product;
  qty: number;
}

interface CartState {
  lines: CartLine[];
}

const initialState: CartState = { lines: [] };

export const CartStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    count: computed(() => store.lines().reduce((total, line) => total + line.qty, 0)),
    subtotal: computed(() =>
      store.lines().reduce((total, line) => total + line.product.price * line.qty, 0),
    ),
    isEmpty: computed(() => store.lines().length === 0),
  })),
  withMethods((store, toaster = inject(Toaster)) => ({
    add(product: Product, qty = 1): void {
      const amount = Math.max(1, qty);
      patchState(store, (state) => {
        const exists = state.lines.some((line) => line.product.id === product.id);
        return {
          lines: exists
            ? state.lines.map((line) =>
                line.product.id === product.id ? { ...line, qty: line.qty + amount } : line,
              )
            : [...state.lines, { product, qty: amount }],
        };
      });
      toaster.info('Agregado al carrito', `${product.name} · ${amount}`);
    },
    increment(id: string): void {
      patchState(store, (state) => ({
        lines: state.lines.map((line) =>
          line.product.id === id ? { ...line, qty: line.qty + 1 } : line,
        ),
      }));
      const line = store.lines().find((item) => item.product.id === id);
      if (line) toaster.info('Cantidad actualizada', `${line.product.name} · ${line.qty + 1}`);
    },
    decrement(id: string): void {
      const line = store.lines().find((item) => item.product.id === id);
      if (!line) return;
      if (line.qty === 1) {
        this.remove(id);
        return;
      }
      patchState(store, (state) => ({
        lines: state.lines.map((item) =>
          item.product.id === id ? { ...item, qty: item.qty - 1 } : item,
        ),
      }));
      toaster.info('Cantidad actualizada', `${line.product.name} · ${line.qty - 1}`);
    },
    remove(id: string): void {
      const line = store.lines().find((item) => item.product.id === id);
      patchState(store, (state) => ({
        lines: state.lines.filter((item) => item.product.id !== id),
      }));
      if (line) toaster.info('Producto quitado', line.product.name);
    },
    clear(): void {
      patchState(store, { lines: [] });
    },
  })),
);
