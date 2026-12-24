import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { Principal } from '../../../../domain/models/principal';

@Injectable()
export class JwtAuth extends JwtBearerProvider<Principal> {
  constructor(registry: AuthenticationRegistry) {
    super({ realm: 'clior' });
    registry.registerProvider(this);
  }
  validate({ sub }: JwtClaims): Principal | null {
    return sub ? { id: sub } : null;
  }
}
