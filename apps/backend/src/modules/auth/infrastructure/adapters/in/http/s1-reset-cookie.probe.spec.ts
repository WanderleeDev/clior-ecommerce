import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { AuthController } from './auth.controller';
import { InvalidOneTimeTokenError } from '../../../../domain/errors/auth-flow.errors';
import {
  ChangePasswordPort, LogoutPort, RefreshAuthPort, RequestPasswordResetPort, RequestVerificationPort,
  ResetPasswordPort, UpdateNamePort, VerifyEmailPort,
} from '../../../../application/ports/in/auth-flow.ports';
import { GetCurrentUserPort } from '../../../../application/ports/in/get-current-user.port';
import { LoginUserPort } from '../../../../application/ports/in/login-user.port';
import { RegisterUserPort } from '../../../../application/ports/in/register-user.port';
import { GlobalExceptionFilter } from '../../../../../../shared/infrastructure/http/global-exception.filter';

describe('S1 independent reset-cookie probes (real HTTP)', () => {
  let app: INestApplication;
  let base: string;
  let prevAppUrl: string | undefined;
  let prevNodeEnv: string | undefined;
  const resetExecute = jest.fn();

  beforeAll(async () => {
    const noop = { execute: jest.fn() };
    const mod = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: RegisterUserPort, useValue: noop },
        { provide: LoginUserPort, useValue: noop },
        { provide: GetCurrentUserPort, useValue: noop },
        { provide: RefreshAuthPort, useValue: { execute: jest.fn() } },
        { provide: LogoutPort, useValue: noop },
        { provide: VerifyEmailPort, useValue: noop },
        { provide: RequestVerificationPort, useValue: noop },
        { provide: RequestPasswordResetPort, useValue: noop },
        { provide: ResetPasswordPort, useValue: { execute: resetExecute } },
        { provide: UpdateNamePort, useValue: noop },
        { provide: ChangePasswordPort, useValue: noop },
      ],
    }).compile();
    app = mod.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.listen(0);
    base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
    prevAppUrl = process.env.APP_URL;
    prevNodeEnv = process.env.NODE_ENV;
    process.env.APP_URL = base;
    process.env.NODE_ENV = 'test';
  });

  afterAll(async () => {
    await app.close();
    if (prevAppUrl === undefined) delete process.env.APP_URL; else process.env.APP_URL = prevAppUrl;
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = prevNodeEnv;
  });

  function postReset(): Promise<Response> {
    return fetch(`${base}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'one-time-token', password: 'New-secure-password1!' }),
    });
  }

  it('B1 success: expired refresh_token cookie, Path=/api/auth, use case called', async () => {
    resetExecute.mockReset().mockResolvedValue(undefined);
    const res = await postReset();
    const setCookie = res.headers.get('set-cookie');
    expect(res.status).toBe(200);
    expect(setCookie).toBeTruthy();
    expect(setCookie).toContain('refresh_token=;');
    expect(setCookie).toContain('Path=/api/auth');
    expect(setCookie).toMatch(/Max-Age=0|01 Jan 1970/);
    expect(resetExecute).toHaveBeenCalledWith('one-time-token', 'New-secure-password1!');
  });

  it('B2 invalid token: 400 fixed message and NO Set-Cookie', async () => {
    resetExecute.mockReset().mockRejectedValue(new InvalidOneTimeTokenError());
    const res = await postReset();
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ statusCode: 400, message: 'Invalid or expired token' });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('B3 unexpected failure: 500 and NO Set-Cookie', async () => {
    resetExecute.mockReset().mockRejectedValue(new Error('boom'));
    const res = await postReset();
    expect(res.status).toBe(500);
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});
