import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input, output } from '@angular/core';

/** Emits when the host element enters or leaves the viewport. Browser-only. */
@Directive({
  selector: '[appObserveIntersection]',
  standalone: true,
})
export class ObserveIntersection {
  readonly rootMargin = input('0px');
  readonly threshold = input(0);
  readonly intersecting = output<boolean>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const observer = new IntersectionObserver(
        (entries) => this.intersecting.emit(entries.some((entry) => entry.isIntersecting)),
        { rootMargin: this.rootMargin(), threshold: this.threshold() },
      );
      observer.observe(this.element.nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
