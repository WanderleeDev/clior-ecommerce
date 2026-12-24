import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { ProfileRepositoryPort } from './application/ports/out/profile-repository.port';
import { AddressRepositoryPort } from './application/ports/out/address-repository.port';
import { LoyaltyRepositoryPort } from './application/ports/out/loyalty-repository.port';
import { PrismaProfileRepository } from './infrastructure/adapters/out/persistence/prisma-profile.repository';
import { PrismaAddressRepository } from './infrastructure/adapters/out/persistence/prisma-address.repository';
import { PrismaLoyaltyRepository } from './infrastructure/adapters/out/persistence/prisma-loyalty.repository';
import { ProfileService } from './application/services/profile.service';
import { AddressService } from './application/services/address.service';
import { LoyaltyService } from './application/services/loyalty.service';
import { JwtAuth } from './infrastructure/adapters/out/security/jwt-auth.provider';
import { ProfileController } from './infrastructure/adapters/in/http/profile.controller';
import { AddressController } from './infrastructure/adapters/in/http/address.controller';
import { InternalProfileController } from './infrastructure/adapters/in/http/internal-profile.controller';
import { LoyaltyController } from './infrastructure/adapters/in/http/loyalty.controller';
import { InternalLoyaltyController } from './infrastructure/adapters/in/http/internal-loyalty.controller';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    AuthenticationModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        allowInMemoryStorage: true,
        accessToken: {
          key: config.getOrThrow<string>('JWT_SECRET'),
          issuer: 'http://localhost:3001',
          audience: 'clior-app',
          ttl: '15m',
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ProfileController, AddressController, InternalProfileController, LoyaltyController, InternalLoyaltyController],
  providers: [
    { provide: ProfileRepositoryPort, useClass: PrismaProfileRepository },
    { provide: AddressRepositoryPort, useClass: PrismaAddressRepository },
    { provide: LoyaltyRepositoryPort, useClass: PrismaLoyaltyRepository },
    ProfileService,
    AddressService,
    LoyaltyService,
    JwtAuth,
  ],
  exports: [ProfileRepositoryPort, AddressRepositoryPort, LoyaltyRepositoryPort, ProfileService, AddressService, LoyaltyService],
})
export class ProfileModule {}