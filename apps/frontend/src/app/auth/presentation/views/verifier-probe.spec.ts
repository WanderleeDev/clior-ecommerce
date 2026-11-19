import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RenderMode } from '@angular/ssr';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { appRoutes } from '../../../app.routes';
import { serverRoutes } from '../../../app.routes.server';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthError } from '../../domain/errors/auth.error';
import type { User } from '../../domain/models/auth.model';
import { toAuthError } from '../../infrastructure/adapters/auth-error.mapper';
import { AuthStore } from '../state/auth.store';
import { ProfileView } from './profile.view';

const user: User = {
  id: 'u1', name: 'Maria Torres', email: 'maria@example.com', role: 'customer',
  petType: 'cat', createdAt: '2024-01-15T12:00:00.000Z',
};
const GOOD = 'New-secure-pass1!';

class Spy extends AuthUsecase {
  names: string[] = [];
  passwords: Array<[string, string]> = [];
  logouts = 0;
  fail: AuthError | null = null;
  override updateProfile(name: string): Observable<User> {
    this.names.push(name);
    return this.fail ? throwError(() => this.fail) : of({ ...user, name: 'Server Nombre' });
  }
  override changePassword(c: string, n: string): Observable<void> {
    this.passwords.push([c, n]);
    return this.fail ? throwError(() => this.fail) : of(undefined);
  }
  override logout(): Observable<void> { this.logouts++; return of(undefined); }
  override login(): Observable<never> { throw new Error('unused'); }
  override register(): Observable<never> { throw new Error('unused'); }
  override verifyEmail(): Observable<void> { return of(undefined); }
  override resendVerification(): Observable<void> { return of(undefined); }
  override recover(): Observable<void> { return of(undefined); }
  override resetPassword(): Observable<void> { return of(undefined); }
  override me(): Observable<User | null> { return of(user); }
}

describe('VERIFIER frontend probes (S1/S2/S3/S4/S5)', () => {
  async function render() {
    const spy = new Spy();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ProfileView],
      providers: [provideRouter([]), { provide: AuthUsecase, useValue: spy }],
    }).compileComponents();
    const store = TestBed.inject(AuthStore);
    store.set(user);
    const fixture: ComponentFixture<ProfileView> = TestBed.createComponent(ProfileView);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { spy, store, fixture, el };
  }
  function fill(el: HTMLElement, sel: string, value: string) {
    const i = el.querySelector<HTMLInputElement>(sel);
    if (!i) throw new Error('missing ' + sel);
    i.value = value;
    i.dispatchEvent(new Event('input', { bubbles: true }));
  }
  async function submit(fixture: ComponentFixture<ProfileView>, label: string) {
    (fixture.nativeElement.querySelector(`form[aria-label="${label}"]`) as HTMLFormElement)
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('S2: mapper translates the exact backend messages to the exact Spanish UI copy', () => {
    const wrong = toAuthError(new HttpErrorResponse({ status: 400, error: { message: 'Current password is incorrect' } }));
    expect(wrong.code).toBe('current_password_incorrect');
    expect(wrong.message).toBe('La contraseña actual es incorrecta');
    const weak = toAuthError(new HttpErrorResponse({ status: 400, error: { message: 'Password does not meet the security policy' } }));
    expect(weak.code).toBe('password_policy');
    expect(weak.message).toBe('La contraseña no cumple con la política de seguridad');
    const name = toAuthError(new HttpErrorResponse({ status: 400, error: { message: 'El nombre debe tener al menos 2 caracteres' } }));
    expect(name.code).toBe('validation');
  });

  it('S4: invalid name form sends no request; valid name stores the SERVER-returned user', async () => {
    const bad = await render();
    fill(bad.el, '#profile-name', 'A');
    await submit(bad.fixture, 'Formulario de nombre');
    expect(bad.spy.names).toEqual([]);
    expect(bad.store.user()?.name).toBe('Maria Torres');

    const good = await render();
    fill(good.el, '#profile-name', '  Nuevo Nombre  ');
    await submit(good.fixture, 'Formulario de nombre');
    expect(good.spy.names).toEqual(['Nuevo Nombre']);
    expect(good.store.user()?.name).toBe('Server Nombre');
    expect(good.spy.logouts).toBe(0);
  });

  it('S4: mismatched confirmation sends no request and shows Spanish error', async () => {
    const { spy, fixture, el } = await render();
    fill(el, '#profile-current', 'Old-pass1!');
    fill(el, '#profile-new', GOOD);
    fill(el, '#profile-confirm', 'Different-pass1!');
    await submit(fixture, 'Formulario de cambio de contraseña');
    expect(spy.passwords).toEqual([]);
    expect(el.textContent).toContain('Las contraseñas no coinciden');
  });

  it('S3: password success uses exact args, logs out, clears store; failure does neither', async () => {
    const ok = await render();
    fill(ok.el, '#profile-current', 'Old-pass1!');
    fill(ok.el, '#profile-new', GOOD);
    fill(ok.el, '#profile-confirm', GOOD);
    await submit(ok.fixture, 'Formulario de cambio de contraseña');
    expect(ok.spy.passwords).toEqual([['Old-pass1!', GOOD]]);
    expect(ok.spy.logouts).toBe(1);
    expect(ok.store.user()).toBeNull();

    const ko = await render();
    ko.spy.fail = new AuthError('current_password_incorrect', 'La contraseña actual es incorrecta');
    fill(ko.el, '#profile-current', 'wrong');
    fill(ko.el, '#profile-new', GOOD);
    fill(ko.el, '#profile-confirm', GOOD);
    await submit(ko.fixture, 'Formulario de cambio de contraseña');
    expect(ko.spy.logouts).toBe(0);
    expect(ko.store.user()?.name).toBe('Maria Torres');
    expect(ko.el.textContent).toContain('La contraseña actual es incorrecta');
  });

  it('S4/S5: guarded profile route and render modes', () => {
    const profile = appRoutes.find((r) => r.path === 'cuenta/perfil');
    expect(profile?.canActivate?.length).toBeGreaterThan(0);
    expect(serverRoutes.find((r) => r.path === 'cuenta')?.renderMode).toBe(RenderMode.Server);
    expect(serverRoutes.find((r) => r.path === 'cuenta/perfil')?.renderMode).toBe(RenderMode.Server);
    expect(serverRoutes.find((r) => r.path === 'verificar')?.renderMode).toBe(RenderMode.Client);
    expect(serverRoutes.find((r) => r.path === 'restablecer')?.renderMode).toBe(RenderMode.Client);
    expect(serverRoutes.find((r) => r.path === '**')?.renderMode).toBe(RenderMode.Prerender);
  });
});
