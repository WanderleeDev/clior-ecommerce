import { Module } from '@nestjs/common';
import { ProductController } from './infrastructure/adapters/in/http/product.controller';
import { BrandController } from './infrastructure/adapters/in/http/brand.controller';
import { CategoryController } from './infrastructure/adapters/in/http/category.controller';
import { ListProductsPort } from './application/ports/in/list-products.port';
import { ListBrandsPort } from './application/ports/in/list-brands.port';
import { ListCategoriesPort } from './application/ports/in/list-categories.port';
import { GetProductPort } from './application/ports/in/get-product.port';
import { CreateProductPort } from './application/ports/in/create-product.port';
import { DeleteProductPort, UpdateProductPort, UpdateStockPort } from './application/ports/in/manage-products.port';
import { ListProductsUseCase } from './application/use-cases/list-products.use-case';
import { ListBrandsUseCase } from './application/use-cases/list-brands.use-case';
import { ListCategoriesUseCase } from './application/use-cases/list-categories.use-case';
import { GetProductUseCase } from './application/use-cases/get-product.use-case';
import { CreateProductUseCase } from './application/use-cases/create-product.use-case';
import { DeleteProductUseCase, UpdateProductUseCase, UpdateStockUseCase } from './application/use-cases/manage-products.use-case';
import { ProductRepositoryPort } from './application/ports/out/product-repository.port';
import { BrandRepositoryPort } from './application/ports/out/brand-repository.port';
import { CategoryRepositoryPort } from './application/ports/out/category-repository.port';
import { PrismaProductRepository } from './infrastructure/adapters/out/persistence/prisma-product.repository';
import { PrismaBrandRepository } from './infrastructure/adapters/out/persistence/prisma-brand.repository';
import { PrismaCategoryRepository } from './infrastructure/adapters/out/persistence/prisma-category.repository';

@Module({
  controllers: [ProductController, BrandController, CategoryController],
  providers: [
    { provide: ProductRepositoryPort, useClass: PrismaProductRepository },
    { provide: BrandRepositoryPort, useClass: PrismaBrandRepository },
    { provide: CategoryRepositoryPort, useClass: PrismaCategoryRepository },
{ provide: ListProductsPort, useClass: ListProductsUseCase },
    { provide: ListBrandsPort, useClass: ListBrandsUseCase },
    { provide: ListCategoriesPort, useClass: ListCategoriesUseCase },
    { provide: GetProductPort, useClass: GetProductUseCase },
    { provide: CreateProductPort, useClass: CreateProductUseCase },
    { provide: UpdateProductPort, useClass: UpdateProductUseCase },
    { provide: UpdateStockPort, useClass: UpdateStockUseCase },
    { provide: DeleteProductPort, useClass: DeleteProductUseCase },
  ],
})
export class ProductModule {}
