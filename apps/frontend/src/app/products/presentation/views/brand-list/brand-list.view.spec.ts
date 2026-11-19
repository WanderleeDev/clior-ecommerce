import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { of, Subject, type Observable } from 'rxjs';
import type { Brand } from '../../../domain/models/product.model';
import { ViewBrandsUsecase } from '../../../domain/ports/in/view-brands.usecase';
import { BrandListView } from './brand-list.view';

class FakeBrands extends ViewBrandsUsecase {
  listCalls = 0;
  private readonly subject = new Subject<Brand[]>();

  override list(): Observable<Brand[]> {
    this.listCalls++;
    return this.subject.asObservable();
  }

  override options(): Observable<Array<{ id: string; name: string }>> {
    return of([]);
  }

  emit(brands: Brand[]): void {
    this.subject.next(brands);
  }

  fail(error: unknown): void {
    this.subject.error(error);
  }
}

const brands: Brand[] = [
  {
    name: 'Clior',
    description: 'Marca propia',
    image: '/clior.png',
    imageAlt: 'Logo de Clior',
    tags: [],
  },
  { name: 'Bark', description: 'Snacks', image: '/bark.png', imageAlt: 'Logo de Bark', tags: [] },
  {
    name: 'Bravecto',
    description: 'Protección',
    image: '/bravecto.png',
    imageAlt: 'Logo de Bravecto',
    tags: [],
  },
];

describe('BrandListView', () => {
  let fake: FakeBrands;
  let fixture: ComponentFixture<BrandListView>;
  let el: HTMLElement;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    fake = new FakeBrands();
    await TestBed.configureTestingModule({
      imports: [BrandListView],
      providers: [{ provide: ViewBrandsUsecase, useValue: fake }],
    }).compileComponents();
    fixture = TestBed.createComponent(BrandListView);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  function links(): string[] {
    return Array.from(
      el.querySelectorAll<HTMLAnchorElement>('a[href^="/catalogo?marca="]'),
    ).map((a) => a.getAttribute('href') as string);
  }

  it('shows Spanish loading copy and requests brands once while pending', () => {
    expect(el.textContent).toContain('Cargando marcas');
    expect(fake.listCalls).toBe(1);
    expect(links()).toEqual([]);
  });

  it('renders the count copy and brand links from the API data', () => {
    fake.emit(brands);
    fixture.detectChanges();

    expect(el.textContent).toContain('3 marcas en tienda');
    expect(el.textContent).toContain('2 marcas aliadas');
    expect(links()).toEqual([
      '/catalogo?marca=Clior',
      '/catalogo?marca=Bark',
      '/catalogo?marca=Bravecto',
    ]);
  });

  it('filters by letter without issuing another request', () => {
    fake.emit(brands);
    fixture.detectChanges();
    const initialCalls = fake.listCalls;

    const buttons = Array.from(
      el.querySelectorAll<HTMLButtonElement>('div[aria-label="Filtrar por letra"] button'),
    );
    const b = buttons.find((btn) => btn.textContent?.trim() === 'B');
    if (!b) throw new Error('missing B filter button');
    b.click();
    fixture.detectChanges();

    expect(fake.listCalls).toBe(initialCalls);
    expect(links()).toEqual(['/catalogo?marca=Bark', '/catalogo?marca=Bravecto']);

    b.click();
    fixture.detectChanges();
    expect(links()).toHaveLength(3);
  });

  it('shows Spanish error copy when the request fails', () => {
    fake.fail(new Error('boom'));
    fixture.detectChanges();

    expect(el.textContent).toContain('No pudimos cargar las marcas');
    expect(links()).toEqual([]);
  });
});
