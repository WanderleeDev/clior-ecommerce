import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { AuthController } from './auth.controller';
import { InvalidRefreshTokenError } from '../../../../domain/errors/auth-flow.errors';
import {
  ChangePasswordPort,
  LogoutPort,
  RefreshAuthPort,
  RequestPasswordResetPort,
  RequestVerificationPort,
  ResetPasswordPort,
  UpdateNamePort,
  VerifyEmailPort,
} from '../../../../application/ports/in/auth-flow.ports';
import { GetCurrentUserPort } from '../../../../application/ports/in/get-current-user.port';
import { LoginUserPort } from '../../../../application/ports/in/login-user.port';
import { RegisterUserPort } from '../../../../application/ports/in/register-user.port';
import { GlobalExceptionFilter } from '../../../../../../shared/infrastructure/http/global-exception.filter';

describe('AuthController refresh over real HTTP', () => {
  let app: INestApplication;
  let base: string;
  let previousAppUrl: string | undefined;
  let previousNodeEnv: string | undefined;
  const refreshExecute = jest.fn();

  beforeAll(async () => {
    const noop = { execute: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: RegisterUserPort, useValue: noop },
        { provide: LoginUserPort, useValue: noop },
        { provide: GetCurrentUserPort, useValue: noop },
        { provide: RefreshAuthPort, useValue: { execute: refreshExecute } },
        { provide: LogoutPort, useValue: noop },
        { provide: VerifyEmailPort, useValue: noop },
        { provide: RequestVerificationPort, useValue: noop },
        { provide: RequestPasswordResetPort, useValue: noop },
        { provide: ResetPasswordPort, useValue: noop },
        { provide: UpdateNamePort, useValue: noop },
        { provide: ChangePasswordPort, useValue: noop },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.listen(0);
    base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
    previousAppUrl = process.env.APP_URL;
    previousNodeEnv = process.env.NODE_ENV;
    process.env.APP_URL = base;
    process.env.NODE_ENV = 'test';
  });

  afterAll(async () => {
    await app.close();
    if (previousAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previousAppUrl;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });

  afterEach(() => jest.restoreAllMocks());

  it('answers 204 without rotating or issuing a cookie when no cookie is present', async () => {
    refreshExecute.mockReset();
    const response = await fetch(`${base}/api/auth/refresh`, { method: 'POST' });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(refreshExecute).not.toHaveBeenCalled();
  });

  it('does not log server errors on a guest refresh (no double send)', async () => {
    refreshExecute.mockReset();
    const errors = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await fetch(`${base}/api/auth/refresh`, { method: 'POST' });

    expect(errors).not.toHaveBeenCalled();
  });

  it('answers 200 with a rotated token and cookie for a valid refresh cookie', async () => {
    refreshExecute.mockReset().mockResolvedValue({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      user: {
        id: 'u1',
        email: 'a@b.co',
        name: 'A',
        role: 'user',
        petType: null,
        emailVerifiedAt: new Date(),
        createdAt: new Date(),
      },
    });

    const response = await fetch(`${base}/api/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: 'refresh_token=valid-token' },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toContain('refresh_token=refresh-1');
    expect(await response.json()).toMatchObject({ accessToken: 'access-1' });
    expect(refreshExecute).toHaveBeenCalledWith('valid-token');
  });

  it('clears the refresh cookie after a successful password reset', async () => {
    const response = await fetch(`${base}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'one-time-token', password: 'New-secure-password1!' }),
    });

    expect(response.status).toBe(200);
    const cookie = response.headers.get('set-cookie');
    expect(cookie).toContain('refresh_token=;');
    expect(cookie).toContain('Path=/api/auth');
    expect(cookie).toMatch(/Max-Age=0|01 Jan 1970/);
  });

  it('answers 401 through the global filter for a present but invalid cookie', async () => {
    refreshExecute.mockReset().mockRejectedValue(new InvalidRefreshTokenError('bad token'));

    const response = await fetch(`${base}/api/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: 'refresh_token=definitely-invalid' },
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      statusCode: 401,
      message: 'Invalid refresh token',
    });
  });
});
