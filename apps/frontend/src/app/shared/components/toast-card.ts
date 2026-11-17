import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgxIconify } from 'ngx-iconify-stack';

export type ToastTone = 'info' | 'warning';

/**
 * Toast body rendered by `Toaster` through `toast.custom`.
 *
 * It is intentionally headless on the ngx-sonner side: every color comes from
 * the project tokens (`surface`, `line`, `foreground`, `muted`, `accent`,
 * `star`), so the card follows the active theme (light, dark, mascotas)
 * without duplicating palettes.
 */
@Component({
  selector: 'app-toast-card',
  standalone: true,
  imports: [NgxIconify],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-foreground shadow-lg">
      <span
        class="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full"
        [class]="badgeClass()"
        aria-hidden="true"
      >
        <ngx-iconify [icon]="icon()" [size]="18" />
      </span>
      <div class="min-w-0">
        <p class="font-display text-sm font-bold">{{ title() }}</p>
        @if (description(); as text) {
          <p class="mt-1 text-sm text-muted">{{ text }}</p>
        }
      </div>
    </div>
  `,
})
export class ToastCard {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly tone = input<ToastTone>('info');
  readonly icon = input('lucide:shield-check');

  protected readonly badgeClass = computed(() =>
    this.tone() === 'warning' ? 'bg-star/20 text-star' : 'bg-accent/15 text-accent',
  );
}
