import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthError } from '../../domain/errors/auth.error';
import type { User } from '../../domain/models/auth.model';
import { AuthRepositoryPort } from '../../domain/ports/out/auth-repository.port';
import { authInterceptor } from '../http/auth.interceptor';
import { SessionService } from '../session/session.service';
import { HttpAuthAdapter } from './http-auth.adapter';

const apiUser = {
  id: 'user-1',
  email: 'maria@example.com',
  name: 'Maria',
  role: 'customer',
  petType: 'cat',
  createdAt: '2024-01-15T12:00:00.000Z',
};

const SIGN_IN_URL = '/api/auth/sign-in';
const ME_URL = '/api/me';

describe('HttpAuthAdapter', () => {
  let adapter: AuthRepositoryPort;
  let session: SessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthRepositoryPort, useClass: HttpAuthAdapter },
      ],
    });
    adapter = TestBed.inject(AuthRepositoryPort);
    session = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('logs in against the proxied API, hydrates via /me and keeps the access token in memory', () => {
    let user: User | undefined;
    adapter
      .login({ email: 'maria@example.com', password: 'Secure-password1!' })
      .subscribe((value) => (user = value));

    const request = http.expectOne(SIGN_IN_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({
      email: 'maria@example.com',
      password: 'Secure-password1!',
    });

    request.flush({ accessToken: 'access-1', expiresIn: 900 });
    http.expectOne(ME_URL).flush(apiUser);

    expect(user?.name).toBe('Maria');
    expect(user?.petType).toBe('cat');
    expect(session.token()).toBe('access-1');
  });

  it.each([
    [401, { message: 'Invalid credentials' }, 'invalid_credentials'],
    [401, { message: 'Account is temporarily locked' }, 'locked'],
    [403, { message: 'Email address must be verified before login' }, 'unverified'],
  ] as const)('maps login status %s to the typed code %s', (status, body, code) => {
    let caught: unknown;
    adapter
      .login({ email: 'maria@example.com', password: 'wrong' })
      .subscribe({ error: (error: unknown) => (caught = error) });

    http.expectOne(SIGN_IN_URL).flush(body, { status, statusText: 'Error' });

    expect(caught).toBeInstanceOf(AuthError);
    expect((caught as AuthError).code).toBe(code);
    expect(session.token()).toBeNull();
    http.expectNone(ME_URL);
  });

  it('revokes the refresh cookie on logout and clears the local session', () => {
    session.setToken('access-1');
    let completed = false;
    adapter.logout().subscribe(() => (completed = true));

    const request = http.expectOne('/api/auth/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);

    request.flush(null);
    expect(completed).toBe(true);
    expect(session.token()).toBeNull();
  });

  it('resolves currentUser to null without any request when there is no session', () => {
    let user: User | null | undefined;
    adapter.currentUser().subscribe((value) => (user = value));

    http.expectNone(ME_URL);
    expect(user).toBeNull();
  });

  it('hydrates currentUser from /me with the in-memory bearer token', () => {
    session.setToken('access-1');
    let user: User | null | undefined;
    adapter.currentUser().subscribe((value) => (user = value));

    const request = http.expectOne(ME_URL);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-1');

    request.flush(apiUser);
    expect(user?.id).toBe('user-1');
  });

  it('requests a password reset through the forgot-password endpoint', () => {
    let completed = false;
    adapter.recover({ email: 'maria@example.com' }).subscribe(() => (completed = true));

    const request = http.expectOne('/api/auth/password/forgot');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'maria@example.com' });

    request.flush(null);
    expect(completed).toBe(true);
  });

  it('resets the password with the single-use token against the real endpoint', () => {
    let completed = false;
    adapter.resetPassword('one-time-token', 'New-secure-password1!').subscribe(() => (completed = true));

    const request = http.expectOne('/api/auth/password/reset');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({
      token: 'one-time-token',
      password: 'New-secure-password1!',
    });

    request.flush(null);
    expect(completed).toBe(true);
  });

  it('maps an expired reset token to a typed Spanish AuthError', () => {
    let caught: unknown;
    adapter.resetPassword('expired', 'New-secure-password1!').subscribe({
      error: (error: unknown) => (caught = error),
    });

    http
      .expectOne('/api/auth/password/reset')
      .flush({ message: 'Invalid or expired token' }, { status: 400, statusText: 'Bad Request' });

    expect(caught).toBeInstanceOf(AuthError);
    expect((caught as AuthError).code).toBe('invalid_token');
    expect((caught as AuthError).message).toBe('El enlace no es válido o ya venció. Pide uno nuevo.');
  });

  // DEFERRED (backend identity contract): PATCH /profile (user-service) returns
  // {userId,name,petType} without email/roles/createdAt, so mapping it straight to
  // the auth User loses identity. The name is also owned by auth-service at
  // registration. Enable once profile identity is merged across auth/user services
  // (or auth-service exposes PATCH /me and user-service syncs the name).
  it.skip('updates the profile name via PATCH /profile and returns the updated user', () => {
    session.setToken('access-1');
    let user: User | undefined;
    adapter.updateProfile('Maria Nueva').subscribe((value) => (user = value));

    const request = http.expectOne('/api/profile');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-1');
    expect(request.request.body).toEqual({ name: 'Maria Nueva' });

    request.flush({ userId: 'user-1', name: 'Server Nombre', petType: 'cat' });
    expect(user?.name).toBe('Server Nombre');
  });

  it('maps an invalid profile name to a typed Spanish AuthError', () => {
    let caught: unknown;
    adapter.updateProfile('X').subscribe({ error: (error: unknown) => (caught = error) });

    http
      .expectOne('/api/profile')
      .flush({ message: 'El nombre debe tener al menos 2 caracteres' }, { status: 400, statusText: 'Bad Request' });

    expect(caught).toBeInstanceOf(AuthError);
    expect((caught as AuthError).code).toBe('validation');
  });

  // DEFERRED (missing backend feature): authenticated password change
  // (verify current password + set a new one) does not exist in auth-service yet.
  // Today only email reset (forgot/reset) is implemented. Enable these when
  // POST /auth/password/change is built in auth-service and exposed via gateway.
  it.skip('changes the password via POST /auth/password/change with credentials', () => {
    session.setToken('access-1');
    let completed = false;
    adapter.changePassword('Old-password1!', 'New-secure-password1!').subscribe(() => (completed = true));

    const request = http.expectOne('/api/auth/password/change');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({
      currentPassword: 'Old-password1!',
      newPassword: 'New-secure-password1!',
    });

    request.flush(null);
    expect(completed).toBe(true);
  });

  it.skip.each([
    ['Current password is incorrect', 'current_password_incorrect', 'La contraseña actual es incorrecta'],
    ['Password does not meet the security policy', 'password_policy', 'La contraseña no cumple con la política de seguridad'],
  ] as const)(
    'maps password-change failure "%s" to a typed Spanish AuthError',
    (apiMessage, code, message) => {
      let caught: unknown;
      adapter.changePassword('wrong', 'New-secure-password1!').subscribe({
        error: (error: unknown) => (caught = error),
      });

      http
        .expectOne('/api/auth/password/change')
        .flush({ message: apiMessage }, { status: 400, statusText: 'Bad Request' });

      expect(caught).toBeInstanceOf(AuthError);
      expect((caught as AuthError).code).toBe(code);
      expect((caught as AuthError).message).toBe(message);
    },
  );
});
