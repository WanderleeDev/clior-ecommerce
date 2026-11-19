import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { ViewBrandsUsecase } from '../../../domain/ports/in/view-brands.usecase';
import type { Brand } from '../../../domain/models/product.model';

@Component({
  selector: 'app-brand-list',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 class="font-display text-3xl font-extrabold md:text-5xl">
        Marcas <span class="text-muted">aliadas.</span>
      </h1>

      @if (loading()) {
        <p class="mt-3 text-muted" role="status">Cargando marcas…</p>
      } @else if (error()) {
        <div
          class="mt-8 rounded-2xl border border-line bg-surface p-10 text-center"
          role="alert"
        >
          <p class="font-display text-xl font-bold">No pudimos cargar las marcas</p>
          <p class="mt-2 text-muted">Inténtalo de nuevo más tarde.</p>
        </div>
      } @else {
        <p class="mt-3 max-w-2xl text-muted">
          {{ brands().length }} marcas en tienda: nuestra marca propia
          <span class="font-bold text-foreground">Clior</span> y
          {{ brands().length - 1 }} marcas aliadas. Solo originales, con registro
          sanitario y fecha vigente.
        </p>

        <div class="mt-8 flex flex-wrap gap-2" aria-label="Filtrar por letra">
          @for (letter of letters(); track letter) {
            <button
              type="button"
              (click)="active.set(active() === letter ? null : letter)"
              [attr.aria-pressed]="active() === letter"
              class="flex h-10 w-10 items-center justify-center rounded-full border text-sm font-bold transition-colors motion-reduce:transition-none"
              [class.border-accent]="active() === letter"
              [class.bg-accent]="active() === letter"
              [class.text-accent-ink]="active() === letter"
              [class.border-line]="active() !== letter"
            >
              {{ letter }}
            </button>
          }
        </div>

        <div class="mt-10 columns-2 gap-8 sm:columns-3 lg:columns-4">
          @for (brand of filtered(); track brand.name; let i = $index) {
            <a
              [href]="'/catalogo?marca=' + brand.name"
              class="mb-8 block break-inside-avoid text-center transition-opacity motion-reduce:transition-none hover:opacity-70"
              [class.text-2xl]="i % 4 === 0"
              [class.md:text-4xl]="i % 4 === 0"
              [class.text-xl]="i % 4 === 1"
              [class.md:text-3xl]="i % 4 === 1"
              [class.text-lg]="i % 4 === 2"
              [class.md:text-2xl]="i % 4 === 2"
              [class.text-base]="i % 4 === 3"
              [class.md:text-xl]="i % 4 === 3"
              [class.font-display]="true"
              [class.font-extrabold]="i % 2 === 0"
              [class.font-bold]="i % 2 !== 0"
              [class.text-muted]="i % 3 === 0"
            >
              {{ brand.name }}
            </a>
          }
        </div>

        @if (!filtered().length) {
          <div class="mt-4 rounded-2xl border border-line bg-surface p-10 text-center">
            <p class="font-display text-xl font-bold">Sin marcas con “{{ active() }}”</p>
            <button
              type="button"
              (click)="active.set(null)"
              class="mt-4 inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-bold transition-colors motion-reduce:transition-none hover:border-accent hover:text-accent"
            >
              Ver todas
            </button>
          </div>
        }
      }
    </section>
  `,
})
export class BrandListView {
  private readonly viewBrands = inject(ViewBrandsUsecase);

  protected readonly brands = signal<Brand[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);
  protected readonly active = signal<string | null>(null);

  protected readonly letters = computed(() =>
    [
      ...new Set(this.brands().map((brand) => brand.name[0].toUpperCase())),
    ].sort(),
  );

  protected readonly filtered = computed(() => {
    const letter = this.active();
    if (!letter) return this.brands();
    return this.brands().filter((brand) => brand.name.startsWith(letter));
  });

  constructor() {
    this.viewBrands.list().subscribe({
      next: (brands) => {
        this.brands.set(brands);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
