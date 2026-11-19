import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SectionTag } from '../../../shared/components/section-tag';
import { AuthError } from '../../domain/errors/auth.error';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthShell } from '../components/auth-shell';
import { FieldErrors } from '../components/field-errors';
import { AuthStore } from '../state/auth.store';
import { focusFirstInvalidField, viewMessage } from '../state/form-helpers';
import { createResendController } from '../state/resend-cooldown';

@Component({
  selector: 'app-login-view',
  standalone: true,
  imports: [FormField, RouterLink, SectionTag, AuthShell, FieldErrors],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell image="/banner-blog.png" imageAlt="Perro golden y gato atigrado descansando juntos sobre el pasto">
      <app-section-tag label="Mi cuenta" />
      <h1 class="mt-3 font-display text-3xl font-extrabold md:text-4xl">
        Inicia <span class="text-muted">sesión.</span>
      </h1>
      <p class="mt-3 text-muted">Bienvenido de vuelta. Tu peludo te extrañó.</p>

      <form
        class="mt-8 space-y-4"
        aria-label="Formulario de inicio de sesión"
        novalidate
        [attr.aria-busy]="submitting()"
        (submit)="onSubmit($event)"
      >
        <fieldset class="contents space-y-4" [disabled]="submitting()">
          <div>
            <label for="login-email" class="text-sm font-medium">Email</label>
            <input
              id="login-email"
              type="email"
              placeholder="tu@correo.com"
              autocomplete="email"
              [formField]="loginForm.email"
              class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            @if (loginForm.email().touched() && loginForm.email().invalid()) {
              <app-field-errors [errors]="loginForm.email().errors()" [ariaLive]="true" />
            }
          </div>
          <div>
            <label for="login-password" class="text-sm font-medium">Contraseña</label>
            <input
              id="login-password"
              type="password"
              placeholder="Tu contraseña"
              autocomplete="current-password"
              [formField]="loginForm.password"
              class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            @if (loginForm.password().touched() && loginForm.password().invalid()) {
              <app-field-errors [errors]="loginForm.password().errors()" [ariaLive]="true" />
            }
          </div>
          @if (error()) {
            <p role="alert" class="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-600">
              {{ error() }}
              @if (unverified()) {
                <button
                  type="button"
                  (click)="onResend()"
                  [disabled]="resendBusy() || cooldown() > 0"
                  class="ml-1 font-medium underline disabled:opacity-60"
                >
                  {{ resendLabel() }}
                </button>
              }
            </p>
          }
          <button
            type="submit"
            [disabled]="submitting()"
            class="inline-flex w-full items-center justify-center rounded-full bg-accent px-6 py-3.5 font-bold text-accent-ink disabled:opacity-50"
          >
            {{ submitting() ? 'Ingresando…' : 'Ingresar' }}
          </button>
        </fieldset>
      </form>

      <div class="mt-6 space-y-2 text-center text-sm">
        <p>
          <a routerLink="/recuperar" class="text-accent hover:underline">¿Olvidaste tu contraseña?</a>
        </p>
        <p class="text-muted">
          ¿Aún no tienes cuenta?
          <a routerLink="/registro" class="font-medium text-accent hover:underline">Regístrate gratis</a>
        </p>
      </div>
    </app-auth-shell>
  `,
})
export class LoginView {
  private readonly auth = inject(AuthUsecase);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly resend = createResendController();

  protected readonly model = signal({ email: '', password: '' });
  protected readonly loginForm = form(this.model, (f) => {
    required(f.email, { message: 'El email es obligatorio' });
    email(f.email, { message: 'Ingresa un email válido' });
    required(f.password, { message: 'La contraseña es obligatoria' });
  });

  protected readonly error = signal<string | null>(null);
  protected readonly unverified = signal(false);
  protected readonly submitting = signal(false);
  protected readonly resendBusy = this.resend.busy;
  protected readonly cooldown = this.resend.cooldown;
  protected readonly resendLabel = this.resend.label;

  constructor() {
    if (this.store.isLoggedIn()) void this.router.navigate(['/cuenta']);
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.submitting()) return;
    this.error.set(null);
    this.unverified.set(false);
    this.submitting.set(true);
    try {
      const ok = await submit(this.loginForm, async () => {
        const user = await firstValueFrom(this.auth.login(this.model()));
        this.store.set(user);
      });
      if (ok) {
        await this.router.navigate(['/cuenta']);
      } else {
        focusFirstInvalidField([
          { id: 'login-email', invalid: this.loginForm.email().invalid() },
          { id: 'login-password', invalid: this.loginForm.password().invalid() },
        ]);
      }
    } catch (error) {
      this.error.set(viewMessage(error, 'No pudimos iniciar sesión. Intenta de nuevo.'));
      this.unverified.set(error instanceof AuthError && error.code === 'unverified');
      this.model.update((m) => ({ ...m, password: '' }));
      this.loginForm.password().reset();
    } finally {
      this.submitting.set(false);
    }
  }

  protected onResend(): Promise<void> {
    return this.resend.run(async () => {
      try {
        await firstValueFrom(this.auth.resendVerification(this.model().email.trim()));
        this.error.set('Te enviamos un nuevo enlace de verificación. Revisa tu bandeja.');
      } catch (error) {
        this.error.set(viewMessage(error, 'No pudimos reenviar el correo. Intenta de nuevo.'));
      }
    });
  }
}