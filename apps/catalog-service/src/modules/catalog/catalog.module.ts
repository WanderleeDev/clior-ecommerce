import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { PrismaModule } from 'src/prisma/prisma.module';
import {
  ProductRepositoryPort, BrandRepositoryPort, CategoryRepositoryPort,
} from './application/ports/out/catalog-repository.port';
import {
  PrismaCatalogRepository, PrismaBrandRepository, PrismaCategoryRepository,
} from './infrastructure/adapters/out/persistence/prisma-catalog.repository';
import { CatalogService } from './application/services/catalog.service';
import { CatalogController } from './infrastructure/adapters/in/http/catalog.controller';
import { JwtAuth } from './infrastructure/adapters/out/security/jwt-auth.provider';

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
  controllers: [CatalogController],
  providers: [
    { provide: ProductRepositoryPort, useClass: PrismaCatalogRepository },
    { provide: BrandRepositoryPort, useClass: PrismaBrandRepository },
    { provide: CategoryRepositoryPort, useClass: PrismaCategoryRepository },
    CatalogService,
    JwtAuth,
  ],
})
export class CatalogModule {}