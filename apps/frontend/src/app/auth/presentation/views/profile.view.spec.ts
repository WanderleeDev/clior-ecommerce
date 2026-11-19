import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RenderMode } from '@angular/ssr';
import { Observable, of, throwError } from 'rxjs';
import { appRoutes } from '../../../app.routes';
import { serverRoutes } from '../../../app.routes.server';
import { AuthUseCase } from '../../application/auth.use-case';
import { AuthError } from '../../domain/errors/auth.error';
import type { User } from '../../domain/models/auth.model';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthRepositoryPort } from '../../domain/ports/out/auth-repository.port';
import { RegistrationRepositoryPort } from '../../domain/ports/out/registration-repository.port';
import { AuthStore } from '../state/auth.store';
import { ProfileView } from './profile.view';

const user: User = {
  id: 'user-1',
  name: 'Maria Torres',
  email: 'maria@example.com',
  role: 'customer',
  petType: 'cat',
  createdAt: '2024-01-15T12:00:00.000Z',
};

const GOOD = 'New-secure-password1!';
const NAME_FORM = 'Formulario de nombre';
const PASSWORD_FORM = 'Formulario de cambio de contraseña';

class FakeAuth extends AuthUsecase {
  readonly profileUpdates: string[] = [];
  readonly passwordChanges: Array<[string, string]> = [];
  readonly logouts: string[] = [];
  profileFailure: AuthError | null = null;
  passwordFailure: AuthError | null = null;
  updatedName = 'Maria Actualizada';

  override updateProfile(name: string): Observable<User> {
    this.profileUpdates.push(name);
    return this.profileFailure
      ? throwError(() => this.profileFailure)
      : of({ ...user, name: this.updatedName });
  }

  override changePassword(currentPassword: string, newPassword: string): Observable<void> {
    this.passwordChanges.push([currentPassword, newPassword]);
    return this.passwordFailure ? throwError(() => this.passwordFailure) : of(undefined);
  }

  override logout(): Observable<void> {
    this.logouts.push('called');
    return of(undefined);
  }

  override login(): Observable<never> {
    throw new Error('unused');
  }
  override register(): Observable<never> {
    throw new Error('unused');
  }
  override verifyEmail(): Observable<void> {
    return of(undefined);
  }
  override resendVerification(): Observable<void> {
    return of(undefined);
  }
  override recover(): Observable<void> {
    return of(undefined);
  }
  override resetPassword(): Observable<void> {
    return of(undefined);
  }
  override me(): Observable<User | null> {
    return of(user);
  }
}

describe('ProfileView (S4/S5)', () => {
  let auth: FakeAuth;
  let store: InstanceType<typeof AuthStore>;

  async function render(): Promise<{ el: HTMLElement; fixture: ComponentFixture<ProfileView> }> {
    TestBed.resetTestingModule();
    auth = new FakeAuth();
    await TestBed.configureTestingModule({
      imports: [ProfileView],
      providers: [provideRouter([]), { provide: AuthUsecase, useValue: auth }],
    }).compileComponents();
    store = TestBed.inject(AuthStore);
    store.set(user);
    const fixture = TestBed.createComponent(ProfileView);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, fixture };
  }

  function fill(el: HTMLElement, selector: string, value: string): void {
    const input = el.querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`missing ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  async function submitForm(fixture: ComponentFixture<ProfileView>, ariaLabel: string): Promise<void> {
    const form = fixture.nativeElement.querySelector(`form[aria-label="${ariaLabel}"]`) as HTMLFormElement;
    if (!form) throw new Error(`missing form ${ariaLabel}`);
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('S4: registers /cuenta/perfil with the auth guard and keeps /cuenta guarded', () => {
    const profileRoute = appRoutes.find((r) => r.path === 'cuenta/perfil');
    expect(profileRoute).toBeDefined();
    expect(profileRoute?.canActivate?.length).toBeGreaterThan(0);
    expect(profileRoute?.loadComponent).toBeTypeOf('function');

    const cuentaRoute = appRoutes.find((r) => r.path === 'cuenta');
    expect(cuentaRoute).toBeDefined();
    expect(cuentaRoute?.canActivate?.length).toBeGreaterThan(0);
  });

  it('S5: account routes are Server-rendered while public and token routes keep their modes', () => {
    expect(serverRoutes.find((r) => r.path === 'cuenta')?.renderMode).toBe(RenderMode.Server);
    expect(serverRoutes.find((r) => r.path === 'cuenta/perfil')?.renderMode).toBe(RenderMode.Server);
    expect(serverRoutes.find((r) => r.path === 'verificar')?.renderMode).toBe(RenderMode.Client);
    expect(serverRoutes.find((r) => r.path === 'restablecer')?.renderMode).toBe(RenderMode.Client);
    expect(serverRoutes.find((r) => r.path === '**')?.renderMode).toBe(RenderMode.Prerender);
  });

  it('pre-fills the current name and updates it through the usecase and store', async () => {
    const { el, fixture } = await render();
    const nameInput = el.querySelector<HTMLInputElement>('#profile-name');
    expect(nameInput?.value).toBe('Maria Torres');

    fill(el, '#profile-name', '  Maria Actualizada  ');
    await submitForm(fixture, NAME_FORM);

    expect(auth.profileUpdates).toEqual(['Maria Actualizada']);
    expect(store.user()?.name).toBe('Maria Actualizada');
    expect(el.textContent).toContain('Nombre actualizado');
  });

  it('does not call updateProfile when the name is blank or shorter than two characters', async () => {
    const cases = [
      ['', 'El nombre es obligatorio'],
      ['   ', 'El nombre es obligatorio'],
      ['A', 'El nombre debe tener al menos 2 caracteres'],
    ] as const;
    for (const [bad, message] of cases) {
      const { el, fixture } = await render();
      fill(el, '#profile-name', bad);
      await submitForm(fixture, NAME_FORM);
      expect(auth.profileUpdates).toEqual([]);
      expect(el.textContent).toContain(message);
    }
  });

  it('shows the mapped Spanish error when updateProfile fails', async () => {
    const { el, fixture } = await render();
    auth.profileFailure = new AuthError('validation', 'Revisa los datos del formulario e intenta de nuevo.');
    fill(el, '#profile-name', 'Nuevo');
    await submitForm(fixture, NAME_FORM);
    expect(el.textContent).toContain('Revisa los datos del formulario e intenta de nuevo.');
    expect(store.user()?.name).toBe('Maria Torres');
  });

  it('changes the password, logs out and clears the local session on success', async () => {
    const { el, fixture } = await render();
    fill(el, '#profile-current', 'Old-password1!');
    fill(el, '#profile-new', GOOD);
    fill(el, '#profile-confirm', GOOD);
    await submitForm(fixture, PASSWORD_FORM);

    expect(auth.passwordChanges).toEqual([['Old-password1!', GOOD]]);
    expect(auth.logouts).toEqual(['called']);
    expect(store.user()).toBeNull();
    expect(el.textContent).toContain('Contraseña actualizada');
    expect(el.querySelector('a[href="/ingresar"]')).not.toBeNull();
  });

  it('enforces the password policy and confirmation and never calls the API when invalid', async () => {
    let renderResult = await render();
    fill(renderResult.el, '#profile-new', GOOD);
    fill(renderResult.el, '#profile-confirm', GOOD);
    await submitForm(renderResult.fixture, PASSWORD_FORM);
    expect(auth.passwordChanges).toEqual([]);
    expect(renderResult.el.textContent).toContain('La contraseña actual es obligatoria');

    renderResult = await render();
    fill(renderResult.el, '#profile-current', 'x');
    fill(renderResult.el, '#profile-new', 'Abcdef1!jkl');
    fill(renderResult.el, '#profile-confirm', 'Abcdef1!jkl');
    await submitForm(renderResult.fixture, PASSWORD_FORM);
    expect(auth.passwordChanges).toEqual([]);
    expect(renderResult.el.textContent).toContain('Mínimo 12 caracteres');

    for (const [pw, message] of [
      ['PASSWORD1234!', 'una minúscula'],
      ['abcdefgh123!', 'una mayúscula'],
      ['Abcdefghijk!', 'un número'],
      ['Abcdefgh1234', 'un símbolo'],
    ] as const) {
      renderResult = await render();
      fill(renderResult.el, '#profile-current', 'x');
      fill(renderResult.el, '#profile-new', pw);
      fill(renderResult.el, '#profile-confirm', pw);
      await submitForm(renderResult.fixture, PASSWORD_FORM);
      expect(auth.passwordChanges).toEqual([]);
      expect(renderResult.el.textContent).toContain('Debe incluir al menos ' + message);
    }

    renderResult = await render();
    fill(renderResult.el, '#profile-current', 'x');
    fill(renderResult.el, '#profile-new', GOOD);
    fill(renderResult.el, '#profile-confirm', 'Other1234!ab');
    await submitForm(renderResult.fixture, PASSWORD_FORM);
    expect(auth.passwordChanges).toEqual([]);
    expect(renderResult.el.textContent).toContain('Las contraseñas no coinciden');
  });

  it('shows Spanish errors for a wrong current password and a weak new password without clearing the session', async () => {
    for (const failure of [
      new AuthError('current_password_incorrect', 'La contraseña actual es incorrecta'),
      new AuthError('password_policy', 'La contraseña no cumple con la política de seguridad'),
    ]) {
      const { el, fixture } = await render();
      auth.passwordFailure = failure;
      fill(el, '#profile-current', 'x');
      fill(el, '#profile-new', GOOD);
      fill(el, '#profile-confirm', GOOD);
      await submitForm(fixture, PASSWORD_FORM);
      expect(el.textContent).toContain(failure.message);
      expect(store.user()?.name).toBe('Maria Torres');
      expect(auth.logouts).toEqual([]);
    }
  });

  it('delegates updateProfile and changePassword through AuthUseCase to the repository', () => {
    class Repo extends AuthRepositoryPort {
      readonly profiles: string[] = [];
      readonly passwords: Array<[string, string]> = [];
      override updateProfile(name: string): Observable<User> {
        this.profiles.push(name);
        return of(user);
      }
      override changePassword(currentPassword: string, newPassword: string): Observable<void> {
        this.passwords.push([currentPassword, newPassword]);
        return of(undefined);
      }
      override login(): Observable<never> {
        throw new Error('unused');
      }
      override recover(): Observable<void> {
        return of(undefined);
      }
      override resetPassword(): Observable<void> {
        return of(undefined);
      }
      override currentUser(): Observable<null> {
        return of(null);
      }
      override logout(): Observable<void> {
        return of(undefined);
      }
    }
    const repo = new Repo();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        AuthUseCase,
        { provide: AuthRepositoryPort, useValue: repo },
        { provide: RegistrationRepositoryPort, useValue: {} },
      ],
    });
    const usecase = TestBed.inject(AuthUseCase);
    usecase.updateProfile('Delegated Name').subscribe();
    usecase.changePassword('old', 'new').subscribe();
    expect(repo.profiles).toEqual(['Delegated Name']);
    expect(repo.passwords).toEqual([['old', 'new']]);
  });
});
