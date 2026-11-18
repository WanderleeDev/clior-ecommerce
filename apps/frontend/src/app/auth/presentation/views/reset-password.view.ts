import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, form, minLength, required, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SectionTag } from '../../../shared/components/section-tag';
import { AuthShell } from '../components/auth-shell';
import { AuthError } from '../../domain/errors/auth.error';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthStore } from '../state/auth.store';

type ResetState = 'form' | 'done' | 'invalid' | 'missing';

interface ResetModel {
  password: string;
  confirmPassword: string;
}

/** Client-side mirror of the backend @IsStrongPassword policy (AC-004-05). */
const PASSWORD_RULES: ReadonlyArray<{ test: RegExp; message: string }> = [
  { test: /[a-z]/, message: 'Debe incluir al menos una minúscula' },
  { test: /[A-Z]/, message: 'Debe incluir al menos una mayúscula' },
  { test: /\d/, message: 'Debe incluir al menos un número' },
  { test: /[^A-Za-z0-9]/, message: 'Debe incluir al menos un símbolo (ej. ! # $)' },
];

/**
 * Landing screen for the password reset link (`/restablecer?token=…`).
 * Client-rendered on purpose: the token is single-use, so neither the
 * prerenderer nor the SSR renderer may spend it before the browser runs.
 */
@Component({
  selector: 'app-reset-password-view',
  standalone: true,
  imports: [FormField, RouterLink, SectionTag, AuthShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell image="/banner-blog.png" imageAlt="Perro golden y gato atigrado descansando juntos sobre el pasto">
      <app-section-tag label="Mi cuenta" />

      @switch (state()) {
        @case ('missing') {
          <h1 class="mt-3 font-display text-3xl font-extrabold md:text-4xl">
            Este enlace <span class="text-muted">está incompleto.</span>
          </h1>
          <p class="mt-3 text-muted">Abre el enlace tal como llegó en el correo o pide uno nuevo.</p>
          <p class="mt-6">
            <a routerLink="/recuperar" class="font-medium text-accent hover:underline">
              Pedir un nuevo enlace
            </a>
          </p>
        }
        @case ('done') {
          <div class="mt-8 rounded-3xl border border-line bg-surface p-8 text-center" role="status">
            <p class="font-display text-xl font-bold">Contraseña actualizada</p>
            <p class="mt-2 text-sm text-muted">Ya puedes iniciar sesión con tu nueva contraseña.</p>
            <a
              routerLink="/ingresar"
              class="mt-5 inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 font-bold text-accent-ink"
            >
              Iniciar sesión
            </a>
          </div>
        }
        @case ('invalid') {
          <h1 class="mt-3 font-display text-3xl font-extrabold md:text-4xl">
            Este enlace <span class="text-muted">ya no sirve.</span>
          </h1>
          <p class="mt-3 text-muted" role="alert">{{ error() }}</p>
          <p class="mt-6">
            <a routerLink="/recuperar" class="font-medium text-accent hover:underline">
              Pedir un nuevo enlace
            </a>
          </p>
        }
        @default {
          <h1 class="mt-3 font-display text-3xl font-extrabold md:text-4xl">
            Elige una <span class="text-muted">nueva contraseña.</span>
          </h1>
          <p class="mt-3 text-muted">
            Debe tener al menos 12 caracteres, una minúscula, una mayúscula, un número y un símbolo.
          </p>

          <form class="mt-8 space-y-4" aria-label="Formulario de nueva contraseña" (submit)="onSubmit($event)">
            <div>
              <label for="reset-password" class="text-sm font-medium">Nueva contraseña</label>
              <input
                id="reset-password"
                type="password"
                autocomplete="new-password"
                [formField]="resetForm.password"
                class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
              />
              @if (resetForm.password().touched() && resetForm.password().invalid()) {
                <p class="mt-1 text-sm text-red-500">
                  @for (e of resetForm.password().errors(); track $index) {
                    {{ e.message }}
                  }
                </p>
              }
            </div>
            <div>
              <label for="reset-confirm" class="text-sm font-medium">Confirmar contraseña</label>
              <input
                id="reset-confirm"
                type="password"
                autocomplete="new-password"
                [formField]="resetForm.confirmPassword"
                class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
              />
              @if (resetForm.confirmPassword().touched() && resetForm.confirmPassword().invalid()) {
                <p class="mt-1 text-sm text-red-500">
                  @for (e of resetForm.confirmPassword().errors(); track $index) {
                    {{ e.message }}
                  }
                </p>
              }
            </div>

            @if (submitError()) {
              <p role="alert" class="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-600">
                {{ submitError() }}
              </p>
            }

            <button
              type="submit"
              [disabled]="busy()"
              class="inline-flex w-full items-center justify-center rounded-full bg-accent px-6 py-3.5 font-bold text-accent-ink disabled:opacity-50"
            >
              {{ busy() ? 'Guardando…' : 'Guardar contraseña' }}
            </button>
          </form>
        }
      }
    </app-auth-shell>
  `,
})
export class ResetPasswordView {
  private readonly auth = inject(AuthUsecase);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(AuthStore);

  protected readonly state = signal<ResetState>('form');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly submitError = signal<string | null>(null);
  private readonly token: string;

  protected readonly model = signal<ResetModel>({ password: '', confirmPassword: '' });
  protected readonly resetForm = form(this.model, (f) => {
    required(f.password, { message: 'La contraseña es obligatoria' });
    minLength(f.password, 12, { message: 'Mínimo 12 caracteres' });
    validate(f.password, ({ value }) => {
      const password = value();
      if (password.length === 0) return null;
      const missing = PASSWORD_RULES.filter((rule) => !rule.test.test(password)).map(
        (rule) => ({ kind: 'password', message: rule.message }),
      );
      return missing.length > 0 ? missing : null;
    });
    validate(f.confirmPassword, ({ valueOf }) => {
      if (valueOf(f.confirmPassword) !== valueOf(f.password)) {
        return {
          kind: 'mismatch',
          message: 'Las contraseñas no coinciden',
          field: f.confirmPassword,
        };
      }
      return null;
    });
  });

  constructor() {
    this.token = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';
    if (this.token.length === 0) this.state.set('missing');
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy() || this.token.length === 0) return;
    this.busy.set(true);
    this.submitError.set(null);
    let requested = false;
    try {
      const ok = await submit(this.resetForm, async () => {
        requested = true;
        await firstValueFrom(this.auth.resetPassword(this.token, this.model().password));
      });
      if (ok) {
        this.state.set('done');
        // The backend already revoked every refresh session; logout clears this
        // browser's cookie and the in-memory access token. A failure here is
        // harmless because those sessions are gone regardless.
        try {
          await firstValueFrom(this.auth.logout());
        } catch {
          // Local cleanup still runs below even if the request fails.
        }
        this.store.clear();
      }
    } catch (error) {
      if (error instanceof AuthError && error.code === 'invalid_token') {
        this.error.set(error.message);
        this.state.set('invalid');
      } else {
        this.submitError.set('No pudimos guardar tu contraseña. Intenta de nuevo.');
      }
    } finally {
      this.busy.set(false);
      // A client-side validation failure never spends the token: keep it in the
      // URL so the customer can correct the form and retry the same link.
      if (requested) this.dropTokenFromUrl();
    }
  }

  /** Keeps the one-time token out of the address bar, history and Referer headers. */
  private dropTokenFromUrl(): void {
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }
}
