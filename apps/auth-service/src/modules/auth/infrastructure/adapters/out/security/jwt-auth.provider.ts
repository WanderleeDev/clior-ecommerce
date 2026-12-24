import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { User } from '../../../../domain/models/user';
import { UserRepositoryPort } from '../../../../application/ports/out/user-repository.port';

@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(private readonly userRepository: UserRepositoryPort, registry: AuthenticationRegistry) {
    super({ realm: 'clior' });
    registry.registerProvider(this, { order: 1 });
  }
  validate({ sub }: JwtClaims) {
    return sub ? this.userRepository.findById(sub) : null;
  }
}