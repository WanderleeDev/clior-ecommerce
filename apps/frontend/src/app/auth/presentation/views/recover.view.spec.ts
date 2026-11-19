import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AuthError } from '../../domain/errors/auth.error';
import type { RegisterResult } from '../../domain/models/auth.model';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { RecoverView } from './recover.view';

class FakeAuth extends AuthUsecase {
  failure: unknown = null;

  override recover(): Observable<void> {
    return this.failure ? throwError(() => this.failure) : of(undefined);
  }

  override verifyEmail(): Observable<void> {
    return of(undefined);
  }

  override resendVerification(): Observable<void> {
    return of(undefined);
  }

  override register(): Observable<RegisterResult> {
    throw new Error('not used');
  }

  override login(): Observable<never> {
    throw new Error('not used');
  }

  override resetPassword(): Observable<void> {
    return of(undefined);
  }

  override me(): Observable<null> {
    return of(null);
  }

  override logout(): Observable<void> {
    return of(undefined);
  }

  override updateProfile(): Observable<never> {
    throw new Error('not used');
  }

  override changePassword(): Observable<never> {
    throw new Error('not used');
  }
}

describe('RecoverView', () => {
  async function render(
    failure: unknown = null,
  ): Promise<{ el: HTMLElement; fixture: ComponentFixture<RecoverView> }> {
    TestBed.resetTestingModule();
    const auth = new FakeAuth();
    auth.failure = failure;
    await TestBed.configureTestingModule({
      imports: [RecoverView],
      providers: [provideRouter([]), { provide: AuthUsecase, useValue: auth }],
    }).compileComponents();

    const fixture = TestBed.createComponent(RecoverView);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, fixture };
  }

  async function submit(fixture: ComponentFixture<RecoverView>): Promise<void> {
    const input = fixture.nativeElement.querySelector('#recover-email') as HTMLInputElement;
    input.value = 'maria@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('shows the translated AuthError message from a mapped failure', async () => {
    const message = 'Demasiados intentos. Espera un minuto y vuelve a probar.';
    const { el, fixture } = await render(new AuthError('throttled', message));

    await submit(fixture);

    expect(el.textContent).toContain(message);
    expect(el.textContent).not.toContain('No pudimos enviar el enlace');
  });

  it('falls back to the generic copy for an unmapped failure', async () => {
    const { el, fixture } = await render(new Error('boom'));

    await submit(fixture);

    expect(el.textContent).toContain('No pudimos enviar el enlace. Intenta de nuevo.');
  });
});
