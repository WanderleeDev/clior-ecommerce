import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AuthError } from '../../domain/errors/auth.error';
import type { RegisterResult } from '../../domain/models/auth.model';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthStore } from '../state/auth.store';
import { ResetPasswordView } from './reset-password.view';

const USER = {
  id: 'user-1', name: 'Maria', email: 'maria@example.com', role: 'customer',
  petType: null, createdAt: '2024-01-15T12:00:00.000Z',
};

class ProbeAuth extends AuthUsecase {
  readonly resets: string[] = [];
  readonly logouts: string[] = [];
  resetFailure: AuthError | null = null;
  logoutThrows = false;
  override resetPassword(token: string, password: string): Observable<void> {
    this.resets.push(`${token}|${password}`);
    return this.resetFailure ? throwError(() => this.resetFailure) : of(undefined);
  }
  override verifyEmail(): Observable<void> { throw new Error('unused'); }
  override resendVerification(): Observable<void> { throw new Error('unused'); }
  override register(): Observable<RegisterResult> { throw new Error('unused'); }
  override login(): Observable<never> { throw new Error('unused'); }
  override recover(): Observable<void> { return of(undefined); }
  override me(): Observable<null> { return of(null); }
  override logout(): Observable<void> {
    this.logouts.push('called');
    return this.logoutThrows ? throwError(() => new Error('network down')) : of(undefined);
  }
  override updateProfile(): Observable<never> { throw new Error('unused'); }
  override changePassword(): Observable<never> { throw new Error('unused'); }
}

interface Opts { token?: string; resetFailure?: AuthError; logoutThrows?: boolean }

describe('S2 independent reset-session probes', () => {
  let auth: ProbeAuth;

  async function render(opts: Opts = {}): Promise<{ el: HTMLElement; fixture: ComponentFixture<ResetPasswordView> }> {
    TestBed.resetTestingModule();
    auth = new ProbeAuth();
    auth.resetFailure = opts.resetFailure ?? null;
    auth.logoutThrows = opts.logoutThrows ?? false;
    await TestBed.configureTestingModule({
      imports: [ResetPasswordView],
      providers: [
        provideRouter([]),
        { provide: AuthUsecase, useValue: auth },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(
          opts.token === undefined ? {} : { token: opts.token },
        ) } } },
      ],
    }).compileComponents();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ResetPasswordView);
    TestBed.inject(AuthStore).set(USER);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, fixture };
  }

  async function submit(fixture: ComponentFixture<ResetPasswordView>, password: string, confirmation = password): Promise<void> {
    const p = fixture.nativeElement.querySelector('#reset-password') as HTMLInputElement;
    const c = fixture.nativeElement.querySelector('#reset-confirm') as HTMLInputElement;
    p.value = password; p.dispatchEvent(new Event('input', { bubbles: true }));
    c.value = confirmation; c.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('P2a success: logout called exactly once and store cleared', async () => {
    const { el, fixture } = await render({ token: 'one-time-token' });
    await submit(fixture, 'New-secure-password1!');
    expect(auth.resets).toEqual(['one-time-token|New-secure-password1!']);
    expect(auth.logouts).toEqual(['called']);
    expect(TestBed.inject(AuthStore).current()).toBeNull();
    expect(el.textContent).toContain('Contraseña actualizada');
  });

  it('P2d logout failure: success state kept, store still cleared, no rethrow', async () => {
    const { el, fixture } = await render({ token: 'one-time-token', logoutThrows: true });
    await submit(fixture, 'New-secure-password1!');
    expect(auth.logouts).toEqual(['called']);
    expect(TestBed.inject(AuthStore).current()).toBeNull();
    expect(el.textContent).toContain('Contraseña actualizada');
  });

  it('P2b invalid token: NO logout and store NOT cleared', async () => {
    const failure = new AuthError('invalid_token', 'El enlace no es válido o ya venció. Pide uno nuevo.');
    const { el, fixture } = await render({ token: 'expired-token', resetFailure: failure });
    await submit(fixture, 'New-secure-password1!');
    expect(auth.logouts).toEqual([]);
    expect(TestBed.inject(AuthStore).current()).toEqual(USER);
    expect(el.textContent).toContain('El enlace no es válido o ya venció');
  });

  it('P2c client-side validation failure: NO logout and store NOT cleared', async () => {
    const { el, fixture } = await render({ token: 'one-time-token' });
    await submit(fixture, 'short', 'different');
    expect(auth.resets).toEqual([]);
    expect(auth.logouts).toEqual([]);
    expect(TestBed.inject(AuthStore).current()).toEqual(USER);
    expect(el.textContent).toContain('Mínimo 12 caracteres');
  });
});
