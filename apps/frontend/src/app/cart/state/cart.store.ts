import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import type { Product } from '../../products/domain/models/product.model';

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
  withMethods((store) => ({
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
    },
    increment(id: string): void {
      patchState(store, (state) => ({
        lines: state.lines.map((line) =>
          line.product.id === id ? { ...line, qty: line.qty + 1 } : line,
        ),
      }));
    },
    decrement(id: string): void {
      patchState(store, (state) => ({
        lines: state.lines.map((line) =>
          line.product.id === id ? { ...line, qty: Math.max(line.qty - 1, 1) } : line,
        ),
      }));
    },
    remove(id: string): void {
      patchState(store, (state) => ({
        lines: state.lines.filter((line) => line.product.id !== id),
      }));
    },
    clear(): void {
      patchState(store, { lines: [] });
    },
  })),
);
