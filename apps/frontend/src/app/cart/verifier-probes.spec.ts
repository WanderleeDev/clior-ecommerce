import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import type { Product } from '../products/domain/models/product.model';
import { ProductPurchase } from '../products/presentation/components/product-purchase/product-purchase';
import { ContentPort } from '../shared/content/domain/content.port';
import { CONTENT_PORT } from '../shared/content/content.token';
import { ContentUsecase } from '../shared/content/application/content.usecase';
import { CartStore } from './state/cart.store';

function p(id: string, price: number): Product {
  return { id, brand: 'M', name: `P ${id}`, price, rating: 4, reviews: 2,
    image: `/${id}.png`, imageAlt: `img ${id}`, category: 'perros' };
}
function button(root: HTMLElement, label: string): HTMLButtonElement {
  const b = Array.from(root.querySelectorAll('button')).find((x) => x.textContent?.includes(label));
  if (!b) throw new Error(`missing button ${label}`);
  return b as HTMLButtonElement;
}

describe('VERIFIER S3 independent probes', () => {
  it('P1 clamps add qty of 0 and negative to one, subtotal stays consistent', () => {
    const s = TestBed.inject(CartStore);
    s.add(p('a', 10), 0); s.add(p('b', 7), -5);
    expect(s.lines().find((l) => l.product.id === 'a')?.qty).toBe(1);
    expect(s.lines().find((l) => l.product.id === 'b')?.qty).toBe(1);
    expect(s.count()).toBe(2); expect(s.subtotal()).toBe(17);
  });
  it('P2 removing one of two lines keeps the other and recomputes count/subtotal', () => {
    const s = TestBed.inject(CartStore);
    s.add(p('a', 10), 2); s.add(p('b', 5), 3);
    expect(s.count()).toBe(5); expect(s.subtotal()).toBe(35);
    s.remove('a');
    expect(s.lines().map((l) => l.product.id)).toEqual(['b']);
    expect(s.count()).toBe(3); expect(s.subtotal()).toBe(15);
  });
  it('P3 clear() empties all derived state', () => {
    const s = TestBed.inject(CartStore);
    s.add(p('a', 10), 2); s.clear();
    expect(s.isEmpty()).toBe(true); expect(s.count()).toBe(0);
    expect(s.subtotal()).toBe(0); expect(s.lines()).toEqual([]);
  });
  it('P4 increment/decrement/remove on unknown id creates no phantom line', () => {
    const s = TestBed.inject(CartStore);
    s.increment('ghost'); s.decrement('ghost'); s.remove('ghost');
    expect(s.lines()).toEqual([]);
  });
  it('P5 qty control caps at 12 and floors at 1; add uses chosen qty', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductPurchase], providers: [provideRouter([])],
    }).compileComponents();
    const cart = TestBed.inject(CartStore);
    const f = TestBed.createComponent(ProductPurchase);
    f.componentRef.setInput('product', p('x', 3)); f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    button(el, '−').click(); f.detectChanges();
    for (let i = 0; i < 20; i++) { button(el, '+').click(); f.detectChanges(); }
    expect(f.nativeElement.querySelector('[aria-label="Cantidad"]')?.textContent).toContain('12');
    button(el, 'Añadir al carrito').click();
    expect(cart.lines()).toEqual([{ product: p('x', 3), qty: 12 }]);
    expect(cart.subtotal()).toBe(36);
  });
  it('P6 buy-now adds the chosen quantity then navigates to /carrito', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductPurchase], providers: [provideRouter([])],
    }).compileComponents();
    const cart = TestBed.inject(CartStore);
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate');
    const f = TestBed.createComponent(ProductPurchase);
    f.componentRef.setInput('product', p('y', 4)); f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    button(el, '+').click(); f.detectChanges(); button(el, '+').click(); f.detectChanges();
    button(el, 'Comprar ahora').click();
    expect(cart.lines()).toEqual([{ product: p('y', 4), qty: 3 }]);
    expect(nav).toHaveBeenCalledWith(['/carrito']);
  });
  it('P7 ContentUsecase reads strictly from injected port, never hardcoded mocks', () => {
    const fake: ContentPort = {
      products: () => of([p('port-only', 99)]), categories: () => of([]),
      shopCategories: () => of([]), testimonials: () => of([]),
      faqs: () => of([]), trustStats: () => of([]),
    };
    TestBed.configureTestingModule({ providers: [{ provide: CONTENT_PORT, useValue: fake }] });
    const c = TestBed.inject(ContentUsecase);
    expect(c.featured()).toEqual([p('port-only', 99)]);
    expect(c.categories()).toEqual([]); expect(c.shopCategories()).toEqual([]);
    expect(c.testimonials()).toEqual([]); expect(c.faqs()).toEqual([]);
    expect(c.trustStats()).toEqual([]);
  });
});
