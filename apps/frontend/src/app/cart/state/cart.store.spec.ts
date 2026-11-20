import { Toaster } from '../../shared/notifications/toaster';
import { TestBed } from '@angular/core/testing';
import type { Product } from '../../products/domain/models/product.model';
import { CartStore } from './cart.store';

function product(id: string, price: number): Product {
  return {
    id,
    brand: 'Marca',
    name: `Producto ${id}`,
    price,
    rating: 4,
    reviews: 3,
    image: `/${id}.png`,
    imageAlt: `Imagen ${id}`,
    category: 'perros',
  };
}

describe('CartStore', () => {
  let store: InstanceType<typeof CartStore>;

  beforeEach(() => {
    store = TestBed.inject(CartStore);
  });

  it('starts with no lines, count and subtotal at zero', () => {
    expect(store.isEmpty()).toBe(true);
    expect(store.count()).toBe(0);
    expect(store.subtotal()).toBe(0);
    expect(store.lines()).toEqual([]);
  });

  it('adds a product as a line carrying the product and quantity', () => {
    const item = product('p1', 10);

    store.add(item, 2);

    expect(store.lines()).toEqual([{ product: item, qty: 2 }]);
    expect(store.isEmpty()).toBe(false);
    expect(store.count()).toBe(2);
    expect(store.subtotal()).toBe(20);
  });

  it('merges repeated adds of the same product into one line', () => {
    const item = product('p1', 10);

    store.add(item, 1);
    store.add(item, 3);

    expect(store.lines()).toEqual([{ product: item, qty: 4 }]);
    expect(store.count()).toBe(4);
    expect(store.subtotal()).toBe(40);
  });

  it('increments and decrements a line, removing it when quantity reaches zero', () => {
    store.add(product('p1', 10));

    store.increment('p1');
    expect(store.lines()[0].qty).toBe(2);

    store.decrement('p1');
    expect(store.lines()[0].qty).toBe(1);

    store.decrement('p1');
    expect(store.lines()).toEqual([]);
    expect(store.isEmpty()).toBe(true);
    expect(store.count()).toBe(0);
    expect(store.subtotal()).toBe(0);
  });

  it('removes a line and recalculates count and subtotal', () => {
    store.add(product('p1', 10));
    store.add(product('p2', 5), 2);

    store.remove('p1');

    expect(store.lines()).toEqual([{ product: product('p2', 5), qty: 2 }]);
    expect(store.count()).toBe(2);
    expect(store.subtotal()).toBe(10);
  });

  it('derives subtotal from every line and quantity', () => {
    store.add(product('p1', 10), 2);
    store.add(product('p2', 5), 3);
    expect(store.subtotal()).toBe(35);

    store.increment('p2');
    expect(store.subtotal()).toBe(40);

    store.decrement('p1');
    expect(store.subtotal()).toBe(30);
  });
});


describe('CartStore toasts', () => {
  it('emits a toaster info on add, remove and quantity changes', () => {
    const toaster = { info: vi.fn() } as unknown as Toaster;
    const store = TestBed.configureTestingModule({
      providers: [{ provide: Toaster, useValue: toaster }],
    }).inject(CartStore);

    store.add({ id: 'p1' } as never, 2);
    expect(toaster.info).toHaveBeenCalledWith('Agregado al carrito', expect.stringContaining('2'));

    store.increment('p1');
    store.decrement('p1');
    store.remove('p1');
    expect((toaster.info as unknown as { mock: { calls: unknown[] } }).mock.calls.length).toBe(4);
  });
});
