import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import { createHash } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Request, Response, NextFunction } from 'express';
import { AuthController } from './auth.controller';
import { GlobalExceptionFilter } from '../../../../../../shared/infrastructure/http/global-exception.filter';
import {
  ChangePasswordPort, UpdateNamePort, LogoutPort, RefreshAuthPort,
  RequestPasswordResetPort, RequestVerificationPort, ResetPasswordPort, VerifyEmailPort,
} from '../../../../application/ports/in/auth-flow.ports';
import { GetCurrentUserPort } from '../../../../application/ports/in/get-current-user.port';
import { LoginUserPort } from '../../../../application/ports/in/login-user.port';
import { RegisterUserPort } from '../../../../application/ports/in/register-user.port';
import { UserRepositoryPort } from '../../../../application/ports/out/user-repository.port';
import { PasswordHasherPort } from '../../../../application/ports/out/password-hasher.port';
import { RefreshSessionPort } from '../../../../application/ports/out/refresh-session.port';
import { UpdateNameUseCase } from '../../../../application/use-cases/update-name.use-case';
import { ChangePasswordUseCase } from '../../../../application/use-cases/change-password.use-case';
import type { AuthUser, AuthUserWithPassword } from '../../../../domain/models/auth-user';

const authenticatedUser: AuthUser = {
  id: 'user-1', email: 'maria@example.com', name: 'Maria', role: 'customer',
  petType: null, emailVerifiedAt: null, createdAt: new Date('2026-01-01T00:00:00.000Z'),
};
const storedUser: AuthUserWithPassword = {
  ...authenticatedUser, passwordHash: 'stored-hash', failedLoginAttempts: 0, lockedUntil: null,
};
type AuthReq = Request & { user: AuthUser };

describe('VERIFIER independent probes (S1/S2/S3)', () => {
  let app: INestApplication;
  let base: string;
  let users: { findById: jest.Mock; findPasswordHashById: jest.Mock; findByEmail: jest.Mock; updateName: jest.Mock; updatePassword: jest.Mock };
  let hasher: { verify: jest.Mock; hash: jest.Mock };
  let sessions: { revokeAllForUser: jest.Mock; revoke: jest.Mock; create: jest.Mock; rotate: jest.Mock };
  let getCurrent: { execute: jest.Mock };

  beforeAll(async () => {
    const noop = { execute: jest.fn() };
    getCurrent = { execute: jest.fn() };
    users = { findById: jest.fn(), findPasswordHashById: jest.fn(), findByEmail: jest.fn(), updateName: jest.fn(), updatePassword: jest.fn() };
    hasher = { verify: jest.fn(), hash: jest.fn() };
    sessions = { revokeAllForUser: jest.fn(), revoke: jest.fn(), create: jest.fn(), rotate: jest.fn() };
    const mod = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: RegisterUserPort, useValue: noop },
        { provide: LoginUserPort, useValue: noop },
        { provide: GetCurrentUserPort, useValue: getCurrent },
        { provide: RefreshAuthPort, useValue: noop },
        { provide: LogoutPort, useValue: noop },
        { provide: VerifyEmailPort, useValue: noop },
        { provide: RequestVerificationPort, useValue: noop },
        { provide: RequestPasswordResetPort, useValue: noop },
        { provide: ResetPasswordPort, useValue: noop },
        { provide: UserRepositoryPort, useValue: users },
        { provide: PasswordHasherPort, useValue: hasher },
        { provide: RefreshSessionPort, useValue: sessions },
        { provide: UpdateNamePort, useClass: UpdateNameUseCase },
        { provide: ChangePasswordPort, useClass: ChangePasswordUseCase },
      ],
    }).compile();
    app = mod.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.use((req: Request, _res: Response, next: NextFunction) => { (req as AuthReq).user = authenticatedUser; next(); });
    await app.listen(0);
    base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });
  afterAll(async () => { await app.close(); });
  beforeEach(() => { jest.resetAllMocks(); getCurrent.execute.mockImplementation(async () => authenticatedUser); });

  const H = { 'Content-Type': 'application/json', Authorization: 'Bearer t' };
  const patch = (path: string, body: unknown) => fetch(`${base}${path}`, { method: 'PATCH', headers: H, body: JSON.stringify(body) });

  it('S1 boundary: name of exactly 2 chars after trim is accepted; public projection has no secrets', async () => {
    users.findById.mockResolvedValue(authenticatedUser);
    users.updateName.mockResolvedValue({ ...authenticatedUser, name: 'Ab' });
    const r = await patch('/api/auth/me', { name: '  Ab  ' });
    expect(r.status).toBe(200);
    expect(users.updateName).toHaveBeenCalledWith('user-1', 'Ab');
    const body = await r.json() as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(['createdAt', 'email', 'id', 'name', 'petType', 'role']);
    expect(body.passwordHash).toBeUndefined();
  });

  it('S1 negative: non-string name is rejected with the Spanish type message and no write', async () => {
    const r = await patch('/api/auth/me', { name: 123 });
    expect(r.status).toBe(400);
    expect((await r.json()).message).toContain('El nombre debe ser texto');
    expect(users.updateName).not.toHaveBeenCalled();
  });

  it('S1 invariant: unknown fields are whitelisted away (no role escalation)', async () => {
    users.findById.mockResolvedValue(authenticatedUser);
    users.updateName.mockResolvedValue({ ...authenticatedUser, name: 'Maria' });
    await patch('/api/auth/me', { name: 'Maria', role: 'admin', passwordHash: 'pwned' });
    expect(users.updateName).toHaveBeenCalledWith('user-1', 'Maria');
  });

  it('S1 interaction: updated name is the same value GET /me returns', async () => {
    let storedName = authenticatedUser.name;
    users.findById.mockImplementation(async () => ({ ...authenticatedUser, name: storedName }));
    users.updateName.mockImplementation(async (_id: string, name: string) => {
      storedName = name;
      return { ...authenticatedUser, name };
    });
    getCurrent.execute.mockImplementation(async () => ({ ...authenticatedUser, name: storedName }));

    await patch('/api/auth/me', { name: 'Nuevo Nombre' });
    const me = await fetch(`${base}/api/auth/me`, { headers: H });
    expect((await me.json() as { name: string }).name).toBe('Nuevo Nombre');
  });

  it('S2 negative: empty currentPassword is rejected by DTO and leaves data byte-identical', async () => {
    const before = createHash('sha256').update(JSON.stringify(storedUser)).digest('hex');
    const r = await patch('/api/auth/me/password', { currentPassword: '', newPassword: 'New-Secure-Pass1!' });
    expect(r.status).toBe(400);
    expect(hasher.verify).not.toHaveBeenCalled();
    expect(users.updatePassword).not.toHaveBeenCalled();
    const after = createHash('sha256').update(JSON.stringify(storedUser)).digest('hex');
    expect(after).toBe(before);
  });

  it('S2 boundary: 11-char otherwise-strong password is rejected; 12-char accepted', async () => {
    const r1 = await patch('/api/auth/me/password', { currentPassword: 'Old-Password1!', newPassword: 'Abcdefghi1!' });
    expect(r1.status).toBe(400);
    expect((await r1.json()).message).toBe('Password does not meet the security policy');
    users.findPasswordHashById.mockResolvedValue(storedUser.passwordHash);
    hasher.verify.mockResolvedValue(true);
    hasher.hash.mockResolvedValue('h');
    const r2 = await patch('/api/auth/me/password', { currentPassword: 'Old-Password1!', newPassword: 'Abcdefghij1!' });
    expect(r2.status).toBe(200);
  });

  it('S2 negative: wrong current with a strong new still reports the fixed current-password message', async () => {
    users.findPasswordHashById.mockResolvedValue(storedUser.passwordHash);
    hasher.verify.mockResolvedValue(false);
    const r = await patch('/api/auth/me/password', { currentPassword: 'Wrong-Password1!', newPassword: 'New-Secure-Pass1!' });
    expect(r.status).toBe(400);
    expect((await r.json()).message).toBe('Current password is incorrect');
    expect(users.updatePassword).not.toHaveBeenCalled();
    expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
  });

  it('S3: success revokes ALL sessions (not single-device) and logout scope is unchanged', async () => {
    users.findPasswordHashById.mockResolvedValue(storedUser.passwordHash);
    hasher.verify.mockResolvedValue(true);
    hasher.hash.mockResolvedValue('newhash');
    const r = await patch('/api/auth/me/password', { currentPassword: 'Old-Password1!', newPassword: 'New-Secure-Pass1!' });
    expect(r.status).toBe(200);
    expect(await r.text()).toBe('');
    expect(sessions.revokeAllForUser).toHaveBeenCalledWith('user-1');
    expect(sessions.revoke).not.toHaveBeenCalled();
  });
});
