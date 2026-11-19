import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { MockInstance } from 'vitest';
import { ActivatedRoute, convertToParamMap, Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AuthError } from '../../domain/errors/auth.error';
import type { RegisterResult } from '../../domain/models/auth.model';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthStore } from '../state/auth.store';
import { ResetPasswordView } from './reset-password.view';

class FakeAuth extends AuthUsecase {
  readonly resets: Array<{ token: string; password: string }> = [];
  readonly logouts: string[] = [];
  failure: AuthError | null = null;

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
    return of(undefined);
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
  failure?: AuthError;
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

  it('does not submit a form when the link has no token', async () => {
    const { element } = await render();

    expect(auth.resets).toEqual([]);
    expect(element.querySelector('form')).toBeNull();
    expect(element.textContent).toContain('Pedir un nuevo enlace');
  });

  it('resets the password once and drops the token from the URL', async () => {
    const { element, fixture } = await render({ token: 'one-time-token' });
    TestBed.inject(AuthStore).set({
      id: 'user-1',
      name: 'Maria',
      email: 'maria@example.com',
      role: 'customer',
      petType: null,
      createdAt: '2024-01-15T12:00:00.000Z',
    });

    await submitPassword(fixture, 'New-secure-password1!');

    expect(auth.resets).toEqual([
      { token: 'one-time-token', password: 'New-secure-password1!' },
    ]);
    expect(element.textContent).toContain('Contraseña actualizada');
    expect(navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
    expect(auth.logouts).toHaveLength(1);
    expect(TestBed.inject(AuthStore).current()).toBeNull();
  });

  it('explains an invalid token in Spanish and offers a new link', async () => {
    const failure = new AuthError(
      'invalid_token',
      'El enlace no es válido o ya venció. Pide uno nuevo.',
    );
    const { element, fixture } = await render({ token: 'expired-token', failure });

    await submitPassword(fixture, 'New-secure-password1!');

    expect(element.textContent).toContain('El enlace no es válido o ya venció. Pide uno nuevo.');
    expect(element.textContent).toContain('Pedir un nuevo enlace');
    expect(navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
  });

  it('rejects a weak password and a mismatched confirmation before calling the API', async () => {
    const { element, fixture } = await render({ token: 'one-time-token' });

    await submitPassword(fixture, 'short', 'different');

    expect(auth.resets).toEqual([]);
    expect(element.textContent).toContain('Mínimo 12 caracteres');
    expect(element.textContent).toContain('Las contraseñas no coinciden');
  });
});
