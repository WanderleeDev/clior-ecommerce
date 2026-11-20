import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { ToastCard } from './toast-card';

function render(tone: 'info' | 'warning', title: string, description?: string): HTMLElement {
  const fixture = TestBed.createComponent(ToastCard);
  fixture.componentRef.setInput('tone', tone);
  fixture.componentRef.setInput('title', title);
  if (description !== undefined) fixture.componentRef.setInput('description', description);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('ToastCard (US-002)', () => {
  it('paints the warning tone with the star token', () => {
    const element = render('warning', 'Aviso');

    const badge = element.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(badge.className).toContain('bg-star/20');
    expect(badge.className).toContain('text-star');
  });

  it('keeps the info tone on the accent token', () => {
    const element = render('info', 'Aviso');

    const badge = element.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(badge.className).toContain('bg-accent/15');
  });

  it('renders the title before the description and omits an empty description', () => {
    const withDescription = render('warning', 'Título', 'Detalle');
    expect(Array.from(withDescription.querySelectorAll('p'), (p) => p.textContent?.trim())).toEqual([
      'Título',
      'Detalle',
    ]);

    const withoutDescription = render('info', 'Solo título');
    expect(Array.from(withoutDescription.querySelectorAll('p'), (p) => p.textContent?.trim())).toEqual(['Solo título']);
  });


  it('shows the Clior Pets logo instead of an icon', () => {
    const element = render('info', 'Agregado al carrito');
    const logo = element.querySelector('img[src="logo-mini.webp"]');
    expect(logo).toBeTruthy();
    expect(logo?.getAttribute('alt')).toBe('Clior Pets');
  });
});
