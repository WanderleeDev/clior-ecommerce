import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Request, Response, NextFunction } from 'express';
import { AuthController } from './auth.controller';
import { GlobalExceptionFilter } from '../../../../../../shared/infrastructure/http/global-exception.filter';
import {
  ChangePasswordPort,
  UpdateNamePort,
  LogoutPort,
  RefreshAuthPort,
  RequestPasswordResetPort,
  RequestVerificationPort,
  ResetPasswordPort,
  VerifyEmailPort,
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
  id: 'user-1',
  email: 'maria@example.com',
  name: 'Maria',
  role: 'customer',
  petType: null,
  emailVerifiedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const storedUser: AuthUserWithPassword = {
  ...authenticatedUser,
  passwordHash: 'stored-hash',
  failedLoginAttempts: 0,
  lockedUntil: null,
};

const OLD_PASSWORD = 'Old-Password1!';
const NEW_PASSWORD = 'New-Secure-Pass1!';

type AuthenticatedRequest = Request & { user: AuthUser };

describe('AuthController profile endpoints over real HTTP', () => {
  let app: INestApplication;
  let base: string;
  let users: {
    findById: jest.Mock;
    findPasswordHashById: jest.Mock;
    findByEmail: jest.Mock;
    updateName: jest.Mock;
    updatePassword: jest.Mock;
  };
  let passwordHasher: { verify: jest.Mock; hash: jest.Mock };
  let sessions: {
    revokeAllForUser: jest.Mock;
    revoke: jest.Mock;
    create: jest.Mock;
    rotate: jest.Mock;
  };

  beforeAll(async () => {
    const noop = { execute: jest.fn() };
    users = {
      findById: jest.fn(),
      findPasswordHashById: jest.fn(),
      findByEmail: jest.fn(),
      updateName: jest.fn(),
      updatePassword: jest.fn(),
    };
    passwordHasher = { verify: jest.fn(), hash: jest.fn() };
    sessions = { revokeAllForUser: jest.fn(), revoke: jest.fn(), create: jest.fn(), rotate: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: RegisterUserPort, useValue: noop },
        { provide: LoginUserPort, useValue: noop },
        { provide: GetCurrentUserPort, useValue: noop },
        { provide: RefreshAuthPort, useValue: noop },
        { provide: LogoutPort, useValue: noop },
        { provide: VerifyEmailPort, useValue: noop },
        { provide: RequestVerificationPort, useValue: noop },
        { provide: RequestPasswordResetPort, useValue: noop },
        { provide: ResetPasswordPort, useValue: noop },
        { provide: UserRepositoryPort, useValue: users },
        { provide: PasswordHasherPort, useValue: passwordHasher },
        { provide: RefreshSessionPort, useValue: sessions },
        { provide: UpdateNamePort, useClass: UpdateNameUseCase },
        { provide: ChangePasswordPort, useClass: ChangePasswordUseCase },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.use((request: Request, _response: Response, next: NextFunction) => {
      (request as AuthenticatedRequest).user = authenticatedUser;
      next();
    });
    await app.listen(0);
    base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  const authHeaders = { 'Content-Type': 'application/json', Authorization: 'Bearer access-token' };

  describe('PATCH /api/auth/me (S1)', () => {
    it('returns the updated public user with a trimmed name', async () => {
      users.findById.mockResolvedValue(authenticatedUser);
      users.updateName.mockResolvedValue({ ...authenticatedUser, name: 'Maria Lopez' });

      const response = await fetch(`${base}/api/auth/me`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ name: '  Maria Lopez  ' }),
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        id: authenticatedUser.id,
        name: 'Maria Lopez',
        email: authenticatedUser.email,
        role: authenticatedUser.role,
        petType: authenticatedUser.petType,
        createdAt: authenticatedUser.createdAt.toISOString(),
      });
      expect(users.updateName).toHaveBeenCalledWith(authenticatedUser.id, 'Maria Lopez');
    });

    it.each(['', 'X', '   '])('rejects invalid name %p with 400 and no write', async (name) => {
      const response = await fetch(`${base}/api/auth/me`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ name }),
      });

      expect(response.status).toBe(400);
      expect((await response.json()).message).toContain('El nombre debe tener al menos 2 caracteres');
      expect(users.updateName).not.toHaveBeenCalled();
    });
  });

  describe('PATCH /api/auth/me/password (S2, S3)', () => {
    it('changes the password, revokes every session and answers 200 with an empty body', async () => {
      users.findPasswordHashById.mockResolvedValue(storedUser.passwordHash);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.hash.mockResolvedValue('new-hash');

      const response = await fetch(`${base}/api/auth/me/password`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ currentPassword: OLD_PASSWORD, newPassword: NEW_PASSWORD }),
      });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe('');
      expect(passwordHasher.verify).toHaveBeenCalledWith('stored-hash', OLD_PASSWORD);
      expect(users.updatePassword).toHaveBeenCalledWith(authenticatedUser.id, 'new-hash');
      expect(sessions.revokeAllForUser).toHaveBeenCalledWith(authenticatedUser.id);
    });

    it('answers 400 with the fixed message when the current password is wrong and leaves data unchanged', async () => {
      users.findPasswordHashById.mockResolvedValue(storedUser.passwordHash);
      passwordHasher.verify.mockResolvedValue(false);

      const response = await fetch(`${base}/api/auth/me/password`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ currentPassword: 'Wrong-Password1!', newPassword: NEW_PASSWORD }),
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ message: 'Current password is incorrect' });
      expect(users.updatePassword).not.toHaveBeenCalled();
      expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
    });

    it('answers 400 with the fixed message for a weak new password and leaves data unchanged', async () => {
      const response = await fetch(`${base}/api/auth/me/password`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ currentPassword: OLD_PASSWORD, newPassword: 'short' }),
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ message: 'Password does not meet the security policy' });
      expect(passwordHasher.verify).not.toHaveBeenCalled();
      expect(users.updatePassword).not.toHaveBeenCalled();
      expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
    });
  });
});
