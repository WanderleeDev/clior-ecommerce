import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import type { Product } from '../products/domain/models/product.model';
import { ProductPurchase } from '../products/presentation/components/product-purchase/product-purchase';
import { CartStore } from './state/cart.store';

const product: Product = {
  id: 'p1',
  brand: 'Marca',
  name: 'Producto de prueba',
  price: 12,
  rating: 4,
  reviews: 5,
  image: '/p1.png',
  imageAlt: 'Imagen de prueba',
  category: 'perros',
};

function buttonWith(
  root: HTMLElement,
  matches: (button: HTMLButtonElement) => boolean,
): HTMLButtonElement {
  const found = Array.from(root.querySelectorAll('button')).find(matches);
  if (!found) throw new Error('Expected button was not rendered');
  return found;
}

describe('ProductPurchase cart actions', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductPurchase],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('uses buttons for the actions instead of links', () => {
    const fixture = TestBed.createComponent(ProductPurchase);
    fixture.componentRef.setInput('product', product);
    fixture.detectChanges();

    const actions = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button, a'),
    ).filter((node) =>
      ['Añadir al carrito', 'Comprar ahora'].some((label) =>
        node.textContent?.includes(label),
      ),
    );
    expect(actions).toHaveLength(2);
    expect(actions.every((node) => node.tagName === 'BUTTON')).toBe(true);
  });

  it('adds the selected quantity to the cart when adding to cart', () => {
    const cart = TestBed.inject(CartStore);
    const fixture = TestBed.createComponent(ProductPurchase);
    fixture.componentRef.setInput('product', product);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const plus = buttonWith(
      element,
      (button) => button.getAttribute('aria-label') === 'Agregar uno',
    );
    plus.click();
    fixture.detectChanges();

    const add = buttonWith(element, (button) =>
      button.textContent?.includes('Añadir al carrito') ?? false,
    );
    add.click();

    expect(cart.lines()).toEqual([{ product, qty: 2 }]);
  });

  it('adds to the cart and navigates to the cart on buy now', () => {
    const cart = TestBed.inject(CartStore);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    const fixture = TestBed.createComponent(ProductPurchase);
    fixture.componentRef.setInput('product', product);
    fixture.detectChanges();

    const buy = buttonWith(
      fixture.nativeElement as HTMLElement,
      (button) => button.textContent?.includes('Comprar ahora') ?? false,
    );
    buy.click();

    expect(cart.lines()).toEqual([{ product, qty: 1 }]);
    expect(navigate).toHaveBeenCalledWith(['/carrito']);
  });
});
