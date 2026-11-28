import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-product-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-skeleton.html',
  styleUrl: './product-skeleton.css',
})
export class ProductSkeleton {
  readonly columns = input.required<number>();
  readonly count = input(6);

  protected readonly cells = computed(() =>
    Array.from({ length: this.count() }, (_, index) => index),
  );
}
