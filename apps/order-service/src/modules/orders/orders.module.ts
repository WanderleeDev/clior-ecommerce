import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { PrismaModule } from 'src/prisma/prisma.module';
import { CartRepositoryPort, OrderRepositoryPort, CatalogProviderPort } from './application/ports/out/shop.ports';
import { PrismaShopRepository } from './infrastructure/adapters/out/persistence/prisma-shop.repository';
import { MockCatalogClient, HttpCatalogClient } from './infrastructure/adapters/out/catalog/catalog.clients';
import { CartService } from './application/services/cart.service';
import { OrderService } from './application/services/order.service';
import { CartController } from './infrastructure/adapters/in/http/cart.controller';
import { OrderController } from './infrastructure/adapters/in/http/order.controller';
import { InternalOrderController } from './infrastructure/adapters/in/http/internal-order.controller';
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
  controllers: [CartController, OrderController, InternalOrderController],
  providers: [
    { provide: CartRepositoryPort, useClass: PrismaShopRepository },
    { provide: OrderRepositoryPort, useClass: PrismaShopRepository },
    {
      provide: CatalogProviderPort,
      useFactory: (config: ConfigService) => {
        const mock = config.get<string>('CATALOG_MOCK') === 'true' || config.get<string>('NODE_ENV') === 'test';
        return mock ? new MockCatalogClient() : new HttpCatalogClient(config);
      },
      inject: [ConfigService],
    },
    CartService,
    OrderService,
    JwtAuth,
  ],
})
export class OrdersModule {}