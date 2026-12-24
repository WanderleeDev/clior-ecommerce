import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { ProfileRepositoryPort } from './application/ports/out/profile-repository.port';
import { AddressRepositoryPort } from './application/ports/out/address-repository.port';
import { PrismaProfileRepository } from './infrastructure/adapters/out/persistence/prisma-profile.repository';
import { PrismaAddressRepository } from './infrastructure/adapters/out/persistence/prisma-address.repository';
import { ProfileService } from './application/services/profile.service';
import { AddressService } from './application/services/address.service';
import { JwtAuth } from './infrastructure/adapters/out/security/jwt-auth.provider';
import { ProfileController } from './infrastructure/adapters/in/http/profile.controller';
import { AddressController } from './infrastructure/adapters/in/http/address.controller';
import { InternalProfileController } from './infrastructure/adapters/in/http/internal-profile.controller';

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
  controllers: [ProfileController, AddressController, InternalProfileController],
  providers: [
    { provide: ProfileRepositoryPort, useClass: PrismaProfileRepository },
    { provide: AddressRepositoryPort, useClass: PrismaAddressRepository },
    ProfileService,
    AddressService,
    JwtAuth,
  ],
  exports: [ProfileRepositoryPort, AddressRepositoryPort, ProfileService, AddressService],
})
export class ProfileModule {}