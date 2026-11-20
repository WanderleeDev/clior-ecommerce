import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { MockInstance } from 'vitest';
import { ActivatedRoute, convertToParamMap, Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AuthUseCase } from '../../application/auth.use-case';
import { AuthError } from '../../domain/errors/auth.error';
import type { RegisterResult, User } from '../../domain/models/auth.model';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthRepositoryPort } from '../../domain/ports/out/auth-repository.port';
import { RegistrationRepositoryPort } from '../../domain/ports/out/registration-repository.port';
import { AuthStore } from '../state/auth.store';
import { ResetPasswordView } from './reset-password.view';

const user: User = {
  id: 'user-1',
  name: 'Maria',
  email: 'maria@example.com',
  role: 'customer',
  petType: null,
  createdAt: '2024-01-15T12:00:00.000Z',
};

const GOOD = 'Abcdefgh1!jk';

class FakeAuth extends AuthUsecase {
  readonly resets: Array<{ token: string; password: string }> = [];
  readonly logouts: string[] = [];
  failure: unknown = null;
  logoutThrows = false;

  override resetPassword(token: string, password: string): Observable<void> {
    this.resets.push({ token, password });
    return this.failure ? throwError(() => this.failure) : of(undefined);
  }

  override verifyEmail(): Observable<void> {
    throw new Error('not used');
  }

  override resendVerification(): Observable<void> {
    throw new Error('not used');
  }

  override register(): Observable<RegisterResult> {
    throw new Error('not used');
  }

  override login(): Observable<never> {
    throw new Error('not used');
  }

  override recover(): Observable<void> {
    return of(undefined);
  }

  override me(): Observable<null> {
    return of(null);
  }

  override logout(): Observable<void> {
    this.logouts.push('called');
    return this.logoutThrows ? throwError(() => new Error('network down')) : of(undefined);
  }

  override updateProfile(): Observable<never> {
    throw new Error('not used');
  }

  override changePassword(): Observable<never> {
    throw new Error('not used');
  }
}

interface RenderOptions {
  token?: string;
  failure?: unknown;
}

describe('ResetPasswordView', () => {
  let auth: FakeAuth;
  let navigate: MockInstance;

  async function render(
    options: RenderOptions = {},
  ): Promise<{ element: HTMLElement; fixture: ComponentFixture<ResetPasswordView> }> {
    TestBed.resetTestingModule();
    auth = new FakeAuth();
    auth.failure = options.failure ?? null;

    await TestBed.configureTestingModule({
      imports: [ResetPasswordView],
      providers: [
        provideRouter([]),
        { provide: AuthUsecase, useValue: auth },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(
                options.token === undefined ? {} : { token: options.token },
              ),
            },
          },
        },
      ],
    }).compileComponents();

    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(ResetPasswordView);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, fixture };
  }

  async function submitPassword(
    fixture: ComponentFixture<ResetPasswordView>,
    password: string,
    confirmation = password,
  ): Promise<void> {
    const passwordInput = fixture.nativeElement.querySelector('#reset-password') as HTMLInputElement;
    const confirmInput = fixture.nativeElement.querySelector('#reset-confirm') as HTMLInputElement;
    passwordInput.value = password;
    passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
    confirmInput.value = confirmation;
    confirmInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('does not submit a form when the link is missing or blank', async () => {
    for (const token of [undefined, '   ']) {
      const { element } = await render({ token });
      expect(auth.resets).toEqual([]);
      expect(element.querySelector('form')).toBeNull();
      expect(element.textContent).toContain('Pedir un nuevo enlace');
    }
  });

  it('resets the password once and drops the token from the URL', async () => {
    const { element, fixture } = await render({ token: 'one-time-token' });
    TestBed.inject(AuthStore).set(user);

    await submitPassword(fixture, 'New-secure-password1!');

    expect(auth.resets).toEqual([
      { token: 'one-time-token', password: 'New-secure-password1!' },
    ]);
    expect(element.textContent).toContain('Contraseña actualizada');
    expect(element.querySelector('a[href="/ingresar"]')).not.toBeNull();
    expect(navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
    expect(auth.logouts).toEqual(['called']);
    expect(TestBed.inject(AuthStore).current()).toBeNull();
  });

  it('explains an invalid token in Spanish and offers a new link without ending the session', async () => {
    const failure = new AuthError(
      'invalid_token',
      'El enlace no es válido o ya venció. Pide uno nuevo.',
    );
    const { element, fixture } = await render({ token: 'expired-token', failure });
    TestBed.inject(AuthStore).set(user);

    await submitPassword(fixture, 'New-secure-password1!');

    expect(element.textContent).toContain('El enlace no es válido o ya venció. Pide uno nuevo.');
    expect(element.textContent).toContain('Pedir un nuevo enlace');
    expect(navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
    expect(auth.logouts).toEqual([]);
    expect(TestBed.inject(AuthStore).current()).toEqual(user);
  });

  it('rejects weak or mismatched passwords before calling the API or ending the session', async () => {
    let result = await render({ token: 'one-time-token' });
    TestBed.inject(AuthStore).set(user);
    expect(result.element.textContent).toContain(
      'al menos 12 caracteres, una minúscula, una mayúscula, un número y un símbolo',
    );
    await submitPassword(result.fixture, 'short', 'different');
    expect(auth.resets).toEqual([]);
    expect(auth.logouts).toEqual([]);
    expect(TestBed.inject(AuthStore).current()).toEqual(user);
    expect(result.element.textContent).toContain('Mínimo 12 caracteres');
    expect(result.element.textContent).toContain('Las contraseñas no coinciden');

    for (const [pw, message] of [
      ['PASSWORD1234!', 'una minúscula'],
      ['abcdefgh123!', 'una mayúscula'],
      ['Abcdefghijk!', 'un número'],
      ['Abcdefgh1234', 'un símbolo'],
    ] as const) {
      result = await render({ token: 'one-time-token' });
      await submitPassword(result.fixture, pw);
      expect(auth.resets).toEqual([]);
      expect(result.element.textContent).toContain('Debe incluir al menos ' + message);
    }
  });

  it('keeps the success state and clears the store when logout fails', async () => {
    const { element, fixture } = await render({ token: 'one-time-token' });
    auth.logoutThrows = true;
    TestBed.inject(AuthStore).set(user);

    await submitPassword(fixture, GOOD);

    expect(auth.logouts).toEqual(['called']);
    expect(TestBed.inject(AuthStore).current()).toBeNull();
    expect(element.textContent).toContain('Contraseña actualizada');
  });

  it('shows the generic failure copy and still drops the token from the URL', async () => {
    const { element, fixture } = await render({
      token: 'one-time-token',
      failure: new Error('boom'),
    });

    await submitPassword(fixture, GOOD);

    expect(element.textContent).toContain('No pudimos guardar tu contraseña. Intenta de nuevo.');
    expect(navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
  });

  it('delegates resetPassword through AuthUseCase to the repository', () => {
    class Repo extends AuthRepositoryPort {
      readonly calls: Array<[string, string]> = [];
      override resetPassword(token: string, password: string): Observable<void> {
        this.calls.push([token, password]);
        return of(undefined);
      }
      override login(): Observable<never> {
        throw new Error('unused');
      }
      override recover(): Observable<void> {
        return of(undefined);
      }
      override currentUser(): Observable<null> {
        return of(null);
      }
      override logout(): Observable<void> {
        return of(undefined);
      }
      override updateProfile(): Observable<never> {
        throw new Error('unused');
      }
      override changePassword(): Observable<never> {
        throw new Error('unused');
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

    TestBed.inject(AuthUseCase).resetPassword('delegated', 'Delegated1!').subscribe();

    expect(repo.calls).toEqual([['delegated', 'Delegated1!']]);
  });
});
