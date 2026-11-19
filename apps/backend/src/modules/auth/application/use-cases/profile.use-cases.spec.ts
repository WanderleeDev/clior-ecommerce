import { BadRequestException } from '@nestjs/common';
import { ChangePasswordUseCase } from './change-password.use-case';
import { UpdateNameUseCase } from './update-name.use-case';
import { LogoutUseCase } from './logout.use-case';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import type { AuthUser, AuthUserWithPassword } from '../../domain/models/auth-user';
import type { UserRepositoryPort } from '../ports/out/user-repository.port';
import type { PasswordHasherPort } from '../ports/out/password-hasher.port';
import type { RefreshSessionPort } from '../ports/out/refresh-session.port';

const user: AuthUser = {
  id: 'user-1',
  email: 'maria@example.com',
  name: 'Maria',
  role: 'customer',
  petType: null,
  emailVerifiedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const storedUser: AuthUserWithPassword = {
  ...user,
  passwordHash: 'stored-hash',
  failedLoginAttempts: 0,
  lockedUntil: null,
};

const OLD_PASSWORD = 'Old-Password1!';
const NEW_PASSWORD = 'New-Secure-Pass1!';

type HttpError = Error & { getStatus(): number };

async function caught(promise: Promise<unknown>): Promise<HttpError> {
  return promise.catch((error: unknown) => error) as Promise<HttpError>;
}

function buildChangePassword() {
  const users = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    updatePassword: jest.fn(),
    updateName: jest.fn(),
  };
  const passwordHasher = {
    verify: jest.fn(),
    hash: jest.fn(),
  };
  const sessions = {
    revokeAllForUser: jest.fn(),
    revoke: jest.fn(),
  };
  const useCase = new ChangePasswordUseCase(
    users as unknown as UserRepositoryPort,
    passwordHasher as unknown as PasswordHasherPort,
    sessions as unknown as RefreshSessionPort,
  );
  return { useCase, users, passwordHasher, sessions };
}

describe('ChangePasswordUseCase (S2)', () => {
  beforeEach(() => jest.resetAllMocks());

  it('verifies the current hash, stores the new hash and revokes every session', async () => {
    const { useCase, users, passwordHasher, sessions } = buildChangePassword();
    users.findById.mockResolvedValue(user);
    users.findByEmail.mockResolvedValue(storedUser);
    passwordHasher.verify.mockResolvedValue(true);
    passwordHasher.hash.mockResolvedValue('new-hash');

    await expect(useCase.execute(user.id, OLD_PASSWORD, NEW_PASSWORD)).resolves.toBeUndefined();

    expect(users.findById).toHaveBeenCalledWith(user.id);
    expect(users.findByEmail).toHaveBeenCalledWith(user.email);
    expect(passwordHasher.verify).toHaveBeenCalledWith('stored-hash', OLD_PASSWORD);
    expect(passwordHasher.hash).toHaveBeenCalledWith(NEW_PASSWORD);
    expect(users.updatePassword).toHaveBeenCalledWith(user.id, 'new-hash');
    expect(sessions.revokeAllForUser).toHaveBeenCalledWith(user.id);
    expect(sessions.revoke).not.toHaveBeenCalled();
  });

  it('rejects a wrong current password without hashing, updating or revoking', async () => {
    const { useCase, users, passwordHasher, sessions } = buildChangePassword();
    users.findById.mockResolvedValue(user);
    users.findByEmail.mockResolvedValue(storedUser);
    passwordHasher.verify.mockResolvedValue(false);

    const error = await caught(useCase.execute(user.id, 'Wrong-Password1!', NEW_PASSWORD));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getStatus()).toBe(400);
    expect(error.message).toBe('Current password is incorrect');
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(users.updatePassword).not.toHaveBeenCalled();
    expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
  });

  it('rejects a weak new password with the fixed policy message and no side effects', async () => {
    const { useCase, users, passwordHasher, sessions } = buildChangePassword();

    const error = await caught(useCase.execute(user.id, OLD_PASSWORD, 'short'));

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getStatus()).toBe(400);
    expect(error.message).toBe('Password does not meet the security policy');
    expect(passwordHasher.verify).not.toHaveBeenCalled();
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(users.updatePassword).not.toHaveBeenCalled();
    expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
  });

  it.each(['Abcdefghi1!', 'abcdefghij1!', 'ABCDEFGHIJ1!', 'Abcdefghijk1'])(
    'rejects policy-invalid new password %p',
    async (weakPassword) => {
      const { useCase, users, sessions } = buildChangePassword();

      const error = await caught(useCase.execute(user.id, OLD_PASSWORD, weakPassword));

      expect(error).toBeInstanceOf(BadRequestException);
      expect(error.message).toBe('Password does not meet the security policy');
      expect(users.updatePassword).not.toHaveBeenCalled();
      expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
    },
  );

  it('accepts a 12-character password that meets every policy rule', async () => {
    const { useCase, users, passwordHasher, sessions } = buildChangePassword();
    users.findById.mockResolvedValue(user);
    users.findByEmail.mockResolvedValue(storedUser);
    passwordHasher.verify.mockResolvedValue(true);
    passwordHasher.hash.mockResolvedValue('twelve-hash');

    await expect(useCase.execute(user.id, OLD_PASSWORD, 'Abcdefghij1!')).resolves.toBeUndefined();

    expect(passwordHasher.hash).toHaveBeenCalledWith('Abcdefghij1!');
    expect(users.updatePassword).toHaveBeenCalledWith(user.id, 'twelve-hash');
    expect(sessions.revokeAllForUser).toHaveBeenCalledWith(user.id);
  });

  it('rejects when the authenticated user no longer exists', async () => {
    const { useCase, users, passwordHasher, sessions } = buildChangePassword();
    users.findById.mockResolvedValue(null);

    const error = await caught(useCase.execute('ghost', OLD_PASSWORD, NEW_PASSWORD));

    expect(error).toBeInstanceOf(UserNotFoundError);
    expect(users.findByEmail).not.toHaveBeenCalled();
    expect(passwordHasher.verify).not.toHaveBeenCalled();
    expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
  });
});

describe('UpdateNameUseCase (S1)', () => {
  beforeEach(() => jest.resetAllMocks());

  it('updates the name through the repository and returns the updated user', async () => {
    const users = { findById: jest.fn(), updateName: jest.fn() };
    users.findById.mockResolvedValue(user);
    users.updateName.mockResolvedValue({ ...user, name: 'Maria Lopez' });
    const useCase = new UpdateNameUseCase(users as unknown as UserRepositoryPort);

    const result = await useCase.execute(user.id, 'Maria Lopez');

    expect(users.updateName).toHaveBeenCalledWith(user.id, 'Maria Lopez');
    expect(result.name).toBe('Maria Lopez');
  });

  it('does not write when the user is missing', async () => {
    const users = { findById: jest.fn(), updateName: jest.fn() };
    users.findById.mockResolvedValue(null);
    const useCase = new UpdateNameUseCase(users as unknown as UserRepositoryPort);

    const error = await caught(useCase.execute('ghost', 'Maria Lopez'));

    expect(error).toBeInstanceOf(UserNotFoundError);
    expect(users.updateName).not.toHaveBeenCalled();
  });
});

describe('logout session scope (D-05 unchanged)', () => {
  it('revokes only the presented token, never every session', async () => {
    const sessions = { revoke: jest.fn(), revokeAllForUser: jest.fn() };
    const useCase = new LogoutUseCase(sessions as unknown as RefreshSessionPort);

    await useCase.execute('device-token');

    expect(sessions.revoke).toHaveBeenCalledWith('device-token');
    expect(sessions.revokeAllForUser).not.toHaveBeenCalled();
  });
});
