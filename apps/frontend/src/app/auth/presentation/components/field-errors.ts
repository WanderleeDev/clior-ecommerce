import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-field-errors',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (list()) {
      <ul class="mt-1 space-y-0.5 text-sm text-red-500">
        @for (error of errors(); track $index) {
          <li>{{ error.message }}</li>
        }
      </ul>
    } @else {
      <p class="mt-1 text-sm text-red-500" [attr.aria-live]="ariaLive() ? 'polite' : null">
        @for (error of errors(); track $index) {
          {{ error.message }}
        }
      </p>
    }
  `,
})
export class FieldErrors {
  readonly errors = input.required<ReadonlyArray<{ readonly message?: string }>>();
  readonly list = input(false);
  readonly ariaLive = input(false);
}
