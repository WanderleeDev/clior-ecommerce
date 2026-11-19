import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { RenderMode } from '@angular/ssr';
import { Observable, of, throwError } from 'rxjs';
import { appRoutes } from '../../../app.routes';
import { serverRoutes } from '../../../app.routes.server';
import { AuthUseCase } from '../../application/auth.use-case';
import type { RegisterResult } from '../../domain/models/auth.model';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthRepositoryPort } from '../../domain/ports/out/auth-repository.port';
import { RegistrationRepositoryPort } from '../../domain/ports/out/registration-repository.port';
import { authInterceptor } from '../../infrastructure/http/auth.interceptor';
import { toAuthError } from '../../infrastructure/adapters/auth-error.mapper';
import { HttpAuthAdapter } from '../../infrastructure/adapters/http-auth.adapter';
import { ResetPasswordView } from './reset-password.view';

class ProbeAuth extends AuthUsecase {
  calls: Array<{ token: string; password: string }> = [];
  failure: unknown = null;
  override resetPassword(t: string, p: string): Observable<void> {
    this.calls.push({ token: t, password: p });
    return this.failure ? throwError(() => this.failure) : of(undefined);
  }
  override verifyEmail(): Observable<void> { throw new Error('unused'); }
  override resendVerification(): Observable<void> { throw new Error('unused'); }
  override register(): Observable<RegisterResult> { throw new Error('unused'); }
  override login(): Observable<never> { throw new Error('unused'); }
  override recover(): Observable<void> { return of(undefined); }
  override me(): Observable<null> { return of(null); }
  override logout(): Observable<void> { return of(undefined); }
  override updateProfile(): Observable<never> { throw new Error('unused'); }
  override changePassword(): Observable<never> { throw new Error('unused'); }
}

describe('US-004 independent regression probes', () => {
  let auth: ProbeAuth;
  let nav: ReturnType<typeof vi.spyOn>;
  const GOOD = 'Abcdefgh1!jk';

  async function render(token?: string, failure: unknown = null) {
    TestBed.resetTestingModule();
    auth = new ProbeAuth();
    auth.failure = failure;
    await TestBed.configureTestingModule({
      imports: [ResetPasswordView],
      providers: [
        provideRouter([]),
        { provide: AuthUsecase, useValue: auth },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(token === undefined ? {} : { token }) } } },
      ],
    }).compileComponents();
    nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ResetPasswordView);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, fixture };
  }

  async function submit(fixture: ComponentFixture<ResetPasswordView>, pw: string, confirm = pw) {
    const p = fixture.nativeElement.querySelector('#reset-password') as HTMLInputElement;
    const c = fixture.nativeElement.querySelector('#reset-confirm') as HTMLInputElement;
    p.value = pw; p.dispatchEvent(new Event('input', { bubbles: true }));
    c.value = confirm; c.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement)
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('S1: restablecer route registered + client-rendered + token consumed from query', async () => {
    expect(appRoutes.find((r) => r.path === 'restablecer')).toBeDefined();
    const resetRoute = serverRoutes.find((r) => r.path === 'restablecer');
    expect(resetRoute?.renderMode).toBe(RenderMode.Client);
    const { fixture } = await render('TK-42');
    await submit(fixture, GOOD);
    expect(auth.calls).toEqual([{ token: 'TK-42', password: GOOD }]);
  });

  it('S5: missing/blank token -> no form, new-link to /recuperar, no submit', async () => {
    for (const t of [undefined, '   ']) {
      const { el } = await render(t);
      expect(el.querySelector('form')).toBeNull();
      expect(el.textContent).toContain('Pedir un nuevo enlace');
      expect(el.querySelector('a[href="/recuperar"]')).not.toBeNull();
      expect(auth.calls).toEqual([]);
    }
  });

  it('S2: Spanish policy text, 12-char boundary, each rule, and confirmation', async () => {
    let { el, fixture } = await render('t');
    expect(el.textContent).toContain('al menos 12 caracteres, una minúscula, una mayúscula, un número y un símbolo');
    await submit(fixture, 'Abcdef1!jkl');
    expect(auth.calls).toEqual([]);
    expect(el.textContent).toContain('Mínimo 12 caracteres');
    ({ el, fixture } = await render('t'));
    await submit(fixture, GOOD);
    expect(auth.calls.length).toBe(1);
    for (const [pw, msg] of [
      ['PASSWORD1234!', 'una minúscula'],
      ['abcdefgh123!', 'una mayúscula'],
      ['Abcdefghijk!', 'un número'],
      ['Abcdefgh1234', 'un símbolo'],
    ] as const) {
      ({ el, fixture } = await render('t'));
      await submit(fixture, pw);
      expect(auth.calls).toEqual([]);
      expect(el.textContent).toContain('Debe incluir al menos ' + msg);
    }
    ({ el, fixture } = await render('t'));
    await submit(fixture, GOOD, 'Other1234!ab');
    expect(el.textContent).toContain('Las contraseñas no coinciden');
  });

  it('S3: success copy + login link + adapter POST body + usecase delegation', async () => {
    const { el, fixture } = await render('t');
    await submit(fixture, GOOD);
    expect(el.textContent).toContain('Contraseña actualizada');
    expect(el.querySelector('a[href="/ingresar"]')).not.toBeNull();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthRepositoryPort, useClass: HttpAuthAdapter },
      ],
    });
    const repo = TestBed.inject(AuthRepositoryPort);
    const http = TestBed.inject(HttpTestingController);
    let done = false;
    repo.resetPassword('ZZ', 'P@ssw0rd-long').subscribe(() => (done = true));
    const req = http.expectOne('/api/auth/reset-password');
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({ token: 'ZZ', password: 'P@ssw0rd-long' });
    req.flush(null);
    expect(done).toBe(true);
    http.verify();
  });

  it('S4: 400 token error -> typed Spanish copy + new link + replaceUrl', async () => {
    const e = toAuthError(new HttpErrorResponse({ status: 400, error: { message: 'Invalid or expired token' } }));
    expect(e.code).toBe('invalid_token');
    expect(e.message).toBe('El enlace no es válido o ya venció. Pide uno nuevo.');
    const { el, fixture } = await render('expired', e);
    await submit(fixture, GOOD);
    expect(el.textContent).toContain('El enlace no es válido o ya venció. Pide uno nuevo.');
    expect(el.querySelector('a[href="/recuperar"]')).not.toBeNull();
    expect(nav).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
  });

  it('S5: replaceUrl after success and after a generic failure', async () => {
    let { fixture } = await render('t');
    await submit(fixture, GOOD);
    expect(nav).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
    ({ fixture } = await render('t', new Error('boom')));
    await submit(fixture, GOOD);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No pudimos guardar tu contraseña. Intenta de nuevo.');
    expect(nav).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
  });

  it('S3: usecase delegates resetPassword to repository with identical args', () => {
    class Repo extends AuthRepositoryPort {
      calls: Array<[string, string]> = [];
      override resetPassword(t: string, p: string): Observable<void> { this.calls.push([t, p]); return of(undefined); }
      override login(): Observable<never> { throw new Error('unused'); }
      override recover(): Observable<void> { return of(undefined); }
      override currentUser(): Observable<null> { return of(null); }
      override logout(): Observable<void> { return of(undefined); }
      override updateProfile(): Observable<never> { throw new Error('unused'); }
      override changePassword(): Observable<never> { throw new Error('unused'); }
    }
    const repo = new Repo();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [AuthUseCase, { provide: AuthRepositoryPort, useValue: repo }, { provide: RegistrationRepositoryPort, useValue: {} }],
    });
    TestBed.inject(AuthUseCase).resetPassword('delegated', 'Delegated1!').subscribe();
    expect(repo.calls).toEqual([['delegated', 'Delegated1!']]);
  });
});
