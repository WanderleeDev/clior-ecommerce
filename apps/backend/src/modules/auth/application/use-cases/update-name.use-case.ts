import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../domain/models/auth-user';
import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { UserRepositoryPort } from '../ports/out/user-repository.port';
import { UpdateNamePort } from '../ports/in/auth-flow.ports';

@Injectable()
export class UpdateNameUseCase extends UpdateNamePort {
  constructor(private readonly users: UserRepositoryPort) {
    super();
  }

  async execute(userId: string, name: string): Promise<AuthUser> {
    const existing = await this.users.findById(userId);
    if (!existing) throw new UserNotFoundError();
    return this.users.updateName(userId, name);
  }
}
