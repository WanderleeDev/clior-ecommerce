import 'reflect-metadata';
import { ResetPasswordUseCase } from './email-auth.use-cases';
import { InvalidOneTimeTokenError } from '../../domain/errors/auth-flow.errors';

describe('S1 independent ResetPasswordUseCase probes', () => {
  function build(consumeResult: { userId: string } | undefined) {
    const calls: Record<string, unknown[][]> = {
      consume: [], genHash: [], updatePassword: [], resetFailedLogins: [], revokeAll: [],
    };
    const tokens = {
      consume: jest.fn(async (hash: string, type: string) => {
        calls.consume.push([hash, type]);
        return consumeResult;
      }),
    };
    const gen = { hash: jest.fn((t: string) => { calls.genHash.push([t]); return `hash:${t}`; }) };
    const users = {
      updatePassword: jest.fn(async (id: string, hash: string) => { calls.updatePassword.push([id, hash]); }),
      resetFailedLogins: jest.fn(async (id: string) => { calls.resetFailedLogins.push([id]); }),
    };
    const hasher = { hash: jest.fn(async (p: string) => `hashed:${p}`) };
    const sessions = { revokeAllForUser: jest.fn(async (id: string) => { calls.revokeAll.push([id]); }) };
    const uc = new ResetPasswordUseCase(
      tokens as never, gen as never, users as never, hasher as never, sessions as never,
    );
    return { uc, calls };
  }

  it('U1 success: consume token, update hash, reset failed logins, revoke all sessions', async () => {
    const ctx = build({ userId: 'user-1' });
    await ctx.uc.execute('raw-token', 'New-password1!');
    expect(ctx.calls.consume).toEqual([['hash:raw-token', 'password_reset']]);
    expect(ctx.calls.genHash).toEqual([['raw-token']]);
    expect(ctx.calls.updatePassword).toEqual([['user-1', 'hashed:New-password1!']]);
    expect(ctx.calls.resetFailedLogins).toEqual([['user-1']]);
    expect(ctx.calls.revokeAll).toEqual([['user-1']]);
  });

  it('U2 invalid token: throws InvalidOneTimeTokenError and performs NO mutation', async () => {
    const ctx = build(undefined);
    await expect(ctx.uc.execute('bad-token', 'x')).rejects.toBeInstanceOf(InvalidOneTimeTokenError);
    expect(ctx.calls.updatePassword).toEqual([]);
    expect(ctx.calls.resetFailedLogins).toEqual([]);
    expect(ctx.calls.revokeAll).toEqual([]);
  });
});
