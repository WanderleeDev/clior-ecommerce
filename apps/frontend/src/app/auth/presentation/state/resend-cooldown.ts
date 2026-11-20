import { computed, DestroyRef, inject, signal, type Signal, type WritableSignal } from '@angular/core';

export const RESEND_COOLDOWN_SECONDS = 60;

export interface ResendCooldown {
  /** Seconds left before the button becomes usable again. `0` means ready. */
  readonly remaining: Signal<number>;
  start(): void;
}

export interface ResendController {
  readonly busy: WritableSignal<boolean>;
  readonly cooldown: Signal<number>;
  readonly label: Signal<string>;
  startCooldown(): void;
  run(action: () => Promise<void>): Promise<void>;
}

/**
 * Countdown shared by the three screens that can resend a verification email
 * (`/registro` success state, `/ingresar` unverified state and `/verificar` failure state).
 *
 * Every step lives in a signal so the button label reacts on its own, and the
 * interval is cleared when the view is destroyed to keep SSR and navigation
 * clean. Must be called in an injection context (a component field initializer).
 */
export function createResendCooldown(seconds: number = RESEND_COOLDOWN_SECONDS): ResendCooldown {
  const destroyRef = inject(DestroyRef);
  const remaining = signal(0);
  let timer: ReturnType<typeof setInterval> | null = null;

  const stop = (): void => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  destroyRef.onDestroy(stop);

  return {
    remaining: remaining.asReadonly(),
    start(): void {
      stop();
      remaining.set(seconds);
      timer = setInterval(() => {
        const next = remaining() - 1;
        remaining.set(next > 0 ? next : 0);
        if (next <= 0) stop();
      }, 1000);
    },
  };
}

export function createResendController(): ResendController {
  const cooldown = createResendCooldown();
  const busy = signal(false);
  const label = computed(() => {
    if (busy()) return 'Reenviando…';
    const seconds = cooldown.remaining();
    return seconds > 0 ? `Reenviar en ${seconds}s` : 'Reenviar correo';
  });

  return {
    busy,
    cooldown: cooldown.remaining,
    label,
    startCooldown: () => cooldown.start(),
    async run(action): Promise<void> {
      if (busy() || cooldown.remaining() > 0) return;
      busy.set(true);
      try {
        await action();
      } finally {
        busy.set(false);
        cooldown.start();
      }
    },
  };
}
