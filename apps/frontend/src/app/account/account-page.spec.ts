import { ErrorHandler } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError, type Observable } from 'rxjs';
import type { User } from '../auth/domain/models/auth.model';
import { AuthUsecase } from '../auth/domain/ports/in/auth.usecase';
import { AuthStore } from '../auth/presentation/state/auth.store';
import { Toaster } from '../shared/notifications/toaster';
import { AccountPage } from './account-page';

const baseUser: User = {
  id: 'user-1',
  name: 'Maria Torres',
  email: 'maria@example.com',
  role: 'customer',
  petType: null,
  createdAt: '2024-01-15T12:00:00.000Z',
  memberSince: 'enero de 2024',
};

class FakeAuth extends AuthUsecase {
  logoutResult: Observable<void> = of(undefined);

  override me(): Observable<User | null> {
    // The page reads the hydrated store; it must not re-fetch the session.
    throw new Error('not used');
  }

  override login(): Observable<never> {
    throw new Error('not used');
  }

  override register(): Observable<never> {
    throw new Error('not used');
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

  override logout(): Observable<void> {
    return this.logoutResult;
  }

  override updateProfile(): Observable<never> {
    throw new Error('not used');
  }

  override changePassword(): Observable<never> {
    throw new Error('not used');
  }
}

describe('AccountPage session display', () => {
  let auth: FakeAuth;
  let store: InstanceType<typeof AuthStore>;

  beforeEach(async () => {
    auth = new FakeAuth();
    await TestBed.configureTestingModule({
      imports: [AccountPage],
      providers: [
        provideRouter([]),
        { provide: AuthUsecase, useValue: auth },
        { provide: Toaster, useValue: { info: vi.fn(), warning: vi.fn() } },
      ],
    }).compileComponents();

    // The app hydrates the store before the first navigation
    // (provideAppInitializer), so the page starts with a session.
    store = TestBed.inject(AuthStore);
    store.set(baseUser);
  });

  it('shows the member-since label from the hydrated session', async () => {
    const fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('enero de 2024');
  });

  it('shows the pet label when the customer chose one', async () => {
    store.set({ ...baseUser, petType: 'cat', pet: 'Gato' });
    const fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Gato');
  });

  it('shows a friendly placeholder instead of an empty pet card', async () => {
    const fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Aún no registraste tu mascota');
  });
});

describe('AccountPage logout (US-002)', () => {
  let auth: FakeAuth;
  let toaster: { info: ReturnType<typeof vi.fn>; warning: ReturnType<typeof vi.fn> };
  let errors: { handleError: ReturnType<typeof vi.fn> };
  let store: InstanceType<typeof AuthStore>;
  let navigate: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<AccountPage>;

  function logoutButton(): HTMLButtonElement {
    const element = fixture.nativeElement as HTMLElement;
    const button = Array.from(element.querySelectorAll('button')).find((item) =>
      item.textContent?.includes('Cerrar sesión'),
    );
    if (!button) throw new Error('logout button not rendered');
    return button;
  }

  beforeEach(async () => {
    auth = new FakeAuth();
    toaster = { info: vi.fn(), warning: vi.fn() };
    errors = { handleError: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [AccountPage],
      providers: [
        provideRouter([]),
        { provide: AuthUsecase, useValue: auth },
        { provide: Toaster, useValue: toaster },
        { provide: ErrorHandler, useValue: errors },
      ],
    }).compileComponents();

    store = TestBed.inject(AuthStore);
    store.set(baseUser);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(AccountPage);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('clears the session and redirects home after the server revokes the token', () => {
    expect(store.current()).toEqual(baseUser);

    logoutButton().click();

    expect(store.current()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(toaster.warning).not.toHaveBeenCalled();
    expect(errors.handleError).not.toHaveBeenCalled();
  });

  it('clears the local session and warns when the server call fails (AC-002-06)', () => {
    auth.logoutResult = throwError(() => new Error('offline'));

    logoutButton().click();

    expect(store.current()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(toaster.warning).toHaveBeenCalledWith(
      'Tu sesión sigue abierta en el servidor',
      expect.stringContaining('no pudimos cerrar la sesión en el servidor'),
    );
  });

  it('reports the failed revocation to the global error handler instead of swallowing it', () => {
    const failure = new Error('offline');
    auth.logoutResult = throwError(() => failure);

    logoutButton().click();

    expect(errors.handleError).toHaveBeenCalledTimes(1);
    expect(errors.handleError).toHaveBeenCalledWith(failure);
  });
});