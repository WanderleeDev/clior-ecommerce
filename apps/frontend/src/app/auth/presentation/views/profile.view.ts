import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormField, form, minLength, required, submit, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { catchError, firstValueFrom, of } from 'rxjs';
import { SectionTag } from '../../../shared/components/section-tag';
import { AuthShell } from '../components/auth-shell';
import { AuthError } from '../../domain/errors/auth.error';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthStore } from '../state/auth.store';

interface NameModel {
  name: string;
}

interface PasswordModel {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const PASSWORD_RULES: ReadonlyArray<{ test: RegExp; message: string }> = [
  { test: /[a-z]/, message: 'Debe incluir al menos una minúscula' },
  { test: /[A-Z]/, message: 'Debe incluir al menos una mayúscula' },
  { test: /\d/, message: 'Debe incluir al menos un número' },
  { test: /[^A-Za-z0-9]/, message: 'Debe incluir al menos un símbolo (ej. ! # $)' },
];

@Component({
  selector: 'app-profile-view',
  standalone: true,
  imports: [FormField, RouterLink, SectionTag, AuthShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-shell image="/banner-blog.png" imageAlt="Perro golden y gato atigrado descansando juntos sobre el pasto">
      <app-section-tag label="Mi cuenta" />
      <h1 class="mt-3 font-display text-3xl font-extrabold md:text-4xl">
        Mi <span class="text-muted">perfil.</span>
      </h1>
      <p class="mt-3 text-muted">Actualiza tu nombre y mantén tu cuenta segura.</p>

      @if (nameSaved()) {
        <p role="status" class="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          Nombre actualizado correctamente.
        </p>
      }

      <form
        class="mt-8 space-y-4"
        aria-label="Formulario de nombre"
        (submit)="onNameSubmit($event)"
      >
        <h2 class="font-display text-lg font-bold">Datos personales</h2>
        <div>
          <label for="profile-name" class="text-sm font-medium">Nombre</label>
          <input
            id="profile-name"
            type="text"
            autocomplete="name"
            [formField]="nameForm.name"
            class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
          @if (nameForm.name().touched() && nameForm.name().invalid()) {
            <p class="mt-1 text-sm text-red-500">
              @for (e of nameForm.name().errors(); track $index) {
                {{ e.message }}
              }
            </p>
          }
        </div>
        @if (nameError()) {
          <p role="alert" class="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-600">
            {{ nameError() }}
          </p>
        }
        <button
          type="submit"
          [disabled]="nameBusy()"
          class="inline-flex w-full items-center justify-center rounded-full bg-accent px-6 py-3.5 font-bold text-accent-ink disabled:opacity-50"
        >
          {{ nameBusy() ? 'Guardando…' : 'Guardar nombre' }}
        </button>
      </form>

      <div class="my-8 border-t border-line"></div>

      @if (passwordDone()) {
        <div class="rounded-3xl border border-line bg-surface p-8 text-center" role="status">
          <p class="font-display text-xl font-bold">Contraseña actualizada</p>
          <p class="mt-2 text-sm text-muted">
            Cerramos tu sesión en todos tus dispositivos. Vuelve a ingresar con tu nueva contraseña.
          </p>
          <a
            routerLink="/ingresar"
            class="mt-5 inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 font-bold text-accent-ink"
          >
            Iniciar sesión
          </a>
        </div>
      } @else {
        <form
          class="space-y-4"
          aria-label="Formulario de cambio de contraseña"
          (submit)="onPasswordSubmit($event)"
        >
          <h2 class="font-display text-lg font-bold">Cambiar contraseña</h2>
          <p class="text-sm text-muted">
            Debe tener al menos 12 caracteres, una minúscula, una mayúscula, un número y un símbolo.
          </p>
          <div>
            <label for="profile-current" class="text-sm font-medium">Contraseña actual</label>
            <input
              id="profile-current"
              type="password"
              autocomplete="current-password"
              [formField]="passwordForm.currentPassword"
              class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            @if (passwordForm.currentPassword().touched() && passwordForm.currentPassword().invalid()) {
              <p class="mt-1 text-sm text-red-500">
                @for (e of passwordForm.currentPassword().errors(); track $index) {
                  {{ e.message }}
                }
              </p>
            }
          </div>
          <div>
            <label for="profile-new" class="text-sm font-medium">Nueva contraseña</label>
            <input
              id="profile-new"
              type="password"
              autocomplete="new-password"
              [formField]="passwordForm.newPassword"
              class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            @if (passwordForm.newPassword().touched() && passwordForm.newPassword().invalid()) {
              <ul class="mt-1 space-y-0.5 text-sm text-red-500">
                @for (e of passwordForm.newPassword().errors(); track $index) {
                  <li>{{ e.message }}</li>
                }
              </ul>
            }
          </div>
          <div>
            <label for="profile-confirm" class="text-sm font-medium">Confirmar contraseña</label>
            <input
              id="profile-confirm"
              type="password"
              autocomplete="new-password"
              [formField]="passwordForm.confirmPassword"
              class="mt-1 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            @if (passwordForm.confirmPassword().touched() && passwordForm.confirmPassword().invalid()) {
              <p class="mt-1 text-sm text-red-500">
                @for (e of passwordForm.confirmPassword().errors(); track $index) {
                  {{ e.message }}
                }
              </p>
            }
          </div>
          @if (passwordError()) {
            <p role="alert" class="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-600">
              {{ passwordError() }}
            </p>
          }
          <button
            type="submit"
            [disabled]="passwordBusy()"
            class="inline-flex w-full items-center justify-center rounded-full bg-accent px-6 py-3.5 font-bold text-accent-ink disabled:opacity-50"
          >
            {{ passwordBusy() ? 'Guardando…' : 'Cambiar contraseña' }}
          </button>
        </form>
      }
    </app-auth-shell>
  `,
})
export class ProfileView {
  private readonly auth = inject(AuthUsecase);
  private readonly store = inject(AuthStore);

  protected readonly nameModel = signal<NameModel>({
    name: this.store.current()?.name ?? '',
  });
  protected readonly nameForm = form(this.nameModel, (f) => {
    validate(f.name, ({ value }) => {
      const name = value().trim();
      if (name.length === 0) {
        return { kind: 'required', message: 'El nombre es obligatorio' };
      }
      if (name.length < 2) {
        return { kind: 'minLength', message: 'El nombre debe tener al menos 2 caracteres' };
      }
      return null;
    });
  });

  protected readonly passwordModel = signal<PasswordModel>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  protected readonly passwordForm = form(this.passwordModel, (f) => {
    required(f.currentPassword, { message: 'La contraseña actual es obligatoria' });
    required(f.newPassword, { message: 'La nueva contraseña es obligatoria' });
    minLength(f.newPassword, 12, { message: 'Mínimo 12 caracteres' });
    validate(f.newPassword, ({ value }) => {
      const password = value();
      if (password.length === 0) return null;
      const missing = PASSWORD_RULES.filter((rule) => !rule.test.test(password)).map(
        (rule) => ({ kind: 'password', message: rule.message }),
      );
      return missing.length > 0 ? missing : null;
    });
    validate(f.confirmPassword, ({ valueOf }) => {
      if (valueOf(f.confirmPassword) !== valueOf(f.newPassword)) {
        return {
          kind: 'mismatch',
          message: 'Las contraseñas no coinciden',
          field: f.confirmPassword,
        };
      }
      return null;
    });
  });

  protected readonly nameError = signal<string | null>(null);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly nameBusy = signal(false);
  protected readonly passwordBusy = signal(false);
  protected readonly nameSaved = signal(false);
  protected readonly passwordDone = signal(false);

  protected async onNameSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.nameBusy()) return;
    this.nameError.set(null);
    this.nameBusy.set(true);
    try {
      const ok = await submit(this.nameForm, async () => {
        const updated = await firstValueFrom(this.auth.updateProfile(this.nameModel().name.trim()));
        this.store.set(updated);
      });
      if (ok) this.nameSaved.set(true);
    } catch (error) {
      this.nameError.set(
        error instanceof AuthError ? error.message : 'No pudimos guardar tu nombre. Intenta de nuevo.',
      );
    } finally {
      this.nameBusy.set(false);
    }
  }

  protected async onPasswordSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.passwordBusy()) return;
    this.passwordError.set(null);
    this.passwordBusy.set(true);
    try {
      const ok = await submit(this.passwordForm, async () => {
        const { currentPassword, newPassword } = this.passwordModel();
        await firstValueFrom(this.auth.changePassword(currentPassword, newPassword));
      });
      if (ok) {
        this.passwordDone.set(true);
        await this.closeSession();
      }
    } catch (error) {
      this.passwordError.set(
        error instanceof AuthError ? error.message : 'No pudimos cambiar tu contraseña. Intenta de nuevo.',
      );
    } finally {
      this.passwordBusy.set(false);
    }
  }

  private async closeSession(): Promise<void> {
    await firstValueFrom(this.auth.logout().pipe(catchError(() => of(undefined))));
    this.store.clear();
  }
}
