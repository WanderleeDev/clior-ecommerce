import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CONTENT_PORT } from '../content.token';

@Injectable({ providedIn: 'root' })
export class ContentUsecase {
  private readonly content = inject(CONTENT_PORT);

  private readonly products = toSignal(this.content.products(), { requireSync: true });

  readonly featured = computed(() => this.products().slice(0, 8));
  readonly categories = toSignal(this.content.categories(), { requireSync: true });
  readonly shopCategories = toSignal(this.content.shopCategories(), { requireSync: true });
  readonly testimonials = toSignal(this.content.testimonials(), { requireSync: true });
  readonly faqs = toSignal(this.content.faqs(), { requireSync: true });
  readonly trustStats = toSignal(this.content.trustStats(), { requireSync: true });
}
