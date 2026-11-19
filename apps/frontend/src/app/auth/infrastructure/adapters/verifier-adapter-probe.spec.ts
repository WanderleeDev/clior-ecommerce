import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthError } from '../../domain/errors/auth.error';
import type { User } from '../../domain/models/auth.model';
import { AuthRepositoryPort } from '../../domain/ports/out/auth-repository.port';
import { authInterceptor } from '../http/auth.interceptor';
import { HttpAuthAdapter } from './http-auth.adapter';

const apiUser = {
  id: 'u1', email: 'maria@example.com', name: 'Server Nombre', role: 'customer',
  petType: null, createdAt: '2024-01-15T12:00:00.000Z',
};

describe('VERIFIER adapter wire probes (S1/S2)', () => {
  let repo: AuthRepositoryPort;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthRepositoryPort, useClass: HttpAuthAdapter },
      ],
    });
    repo = TestBed.inject(AuthRepositoryPort);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('S1: PATCH /me sends only {name} with credentials and maps the response', () => {
    let user: User | undefined;
    repo.updateProfile('Maria Nueva').subscribe((u) => (user = u));
    const req = http.expectOne('/api/auth/me');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({ name: 'Maria Nueva' });
    req.flush(apiUser);
    expect(user?.name).toBe('Server Nombre');
  });

  it('S2: PATCH /me/password sends only {currentPassword,newPassword} and maps 400 to Spanish', () => {
    let caught: unknown;
    repo.changePassword('Old-pass1!', 'New-secure1!').subscribe({ error: (e) => (caught = e) });
    const req = http.expectOne('/api/auth/me/password');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({ currentPassword: 'Old-pass1!', newPassword: 'New-secure1!' });
    req.flush({ statusCode: 400, message: 'Current password is incorrect' }, { status: 400, statusText: 'Bad Request' });
    expect(caught).toBeInstanceOf(AuthError);
    expect((caught as AuthError).code).toBe('current_password_incorrect');
    expect((caught as AuthError).message).toBe('La contraseña actual es incorrecta');
  });
});
