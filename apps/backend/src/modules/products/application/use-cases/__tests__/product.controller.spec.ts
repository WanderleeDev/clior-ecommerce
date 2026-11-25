import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ProductController } from '../../../infrastructure/adapters/in/http/product.controller';
import { AUTH_ROLES_KEY } from '../../../../../modules/auth/infrastructure/adapters/in/http/roles.decorator';
import { IS_PUBLIC_KEY } from '../../../../../shared/infrastructure/http/public.decorator';
import { ListProductsUseCase } from '../list-products.use-case';
import { CreateProductUseCase } from '../create-product.use-case';
import { GetProductUseCase } from '../get-product.use-case';
import { DeleteProductUseCase, UpdateProductUseCase, UpdateStockUseCase } from '../manage-products.use-case';
import { ProductNotFoundError } from '../../../domain/errors/product.errors';
import { ProductRepositoryPort } from '../../ports/out/product-repository.port';
import { ListProductsPort } from '../../ports/in/list-products.port';
import { GetProductPort } from '../../ports/in/get-product.port';
import { CreateProductPort } from '../../ports/in/create-product.port';
import { DeleteProductPort, UpdateProductPort, UpdateStockPort } from '../../ports/in/manage-products.port';
import { InMemoryProductRepository } from '../../../infrastructure/adapters/out/persistence/in-memory-product.repository';
import { ListProductsQueryDto } from '../../../infrastructure/adapters/in/http/list-products-query.dto';

describe('ProductController', () => {
  let controller: ProductController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        { provide: ProductRepositoryPort, useClass: InMemoryProductRepository },
        { provide: ListProductsPort, useClass: ListProductsUseCase },
        { provide: GetProductPort, useClass: GetProductUseCase },
        { provide: CreateProductPort, useClass: CreateProductUseCase },
        { provide: UpdateProductPort, useClass: UpdateProductUseCase },
        { provide: UpdateStockPort, useClass: UpdateStockUseCase },
        { provide: DeleteProductPort, useClass: DeleteProductUseCase },
      ],
    }).compile();

    controller = module.get<ProductController>(ProductController);
  });

  it('lists first page with nextCursor', async () => {
    const result = await controller.list({ limit: 1, sort: 'newest' });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe('p1');
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
    expect(result.prevCursor).toBeNull();
  });

  it('returns second page with cursor and prevCursor echo', async () => {
    const first = await controller.list({ limit: 1, sort: 'newest' });
    expect(first.hasMore).toBe(false);
    expect(first.nextCursor).toBeNull();
  });

  it('rejects tampered cursor', async () => {
    await expect(controller.list({ cursor: 'not-a-cursor', sort: 'newest' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('creates a product and returns 201 payload', async () => {
    const created = await controller.create({
      name: 'Clior Croquetas premium 3kg',
      description: 'Alimento balanceado marca de la casa',
      priceCents: 8990,
      brandId: 'brand-clior',
    });

    expect(created.id).toBeDefined();
    expect(created.name).toBe('Clior Croquetas premium 3kg');

    const fetched = await controller.get(created.id);
    expect(fetched.priceCents).toBe(8990);
  });

  it('updates a product price and stock', async () => {
    const updated = await controller.update('p1', { priceCents: 2999, stock: 10 });

    expect(updated.priceCents).toBe(2999);
    expect(updated.stock).toBe(10);
  });

  it('adjusts stock with delta', async () => {
    await controller.update('p1', { stock: 10 });
    const updated = await controller.updateStock('p1', { delta: -3 });

    expect(updated.stock).toBe(7);
  });

  it('rejects stock adjustment below zero', async () => {
    await controller.update('p1', { stock: 1 });

    await expect(controller.updateStock('p1', { delta: -5 })).rejects.toThrow(BadRequestException);
  });

  it('deletes a product', async () => {
    await controller.remove('p1');

    await expect(controller.get('p1')).rejects.toThrow(ProductNotFoundError);
  });

  it('gets a product by id', async () => {
    const result = await controller.get('p1');
    expect(result.name).toBe('Sample product');
  });

  it('throws ProductNotFoundError for unknown id', async () => {
    await expect(controller.get('missing')).rejects.toThrow(ProductNotFoundError);
  });

  const addProduct = (name: string, priceCents: number, brandId: string, categoryId?: string) =>
    controller.create({ name, description: `${name} description`, priceCents, brandId, categoryId });

  it('returns products from either selected brand', async () => {
    await addProduct('Bark A', 100, 'b1');
    await addProduct('Clior A', 200, 'b2');
    await addProduct('Other A', 300, 'b3');

    const result = await controller.list({ limit: 20, sort: 'price_asc', brandIds: ['b1', 'b2'] } as ListProductsQueryDto);

    expect(result.items.map((p) => p.name).sort()).toEqual(['Bark A', 'Clior A']);
  });

  it('returns products from either selected category', async () => {
    await addProduct('Snack A', 100, 'b1', 'c1');
    await addProduct('Food A', 200, 'b1', 'c2');
    await addProduct('Toy A', 300, 'b1', 'c3');

    const result = await controller.list({ limit: 20, sort: 'price_asc', categoryIds: ['c1', 'c2'] } as ListProductsQueryDto);

    expect(result.items.map((p) => p.name).sort()).toEqual(['Food A', 'Snack A']);
  });

  it('combines plural brands with a singular category (AND across facets)', async () => {
    await addProduct('Bark Snack', 100, 'b1', 'c1');
    await addProduct('Clior Snack', 200, 'b2', 'c1');
    await addProduct('Bark Toy', 300, 'b1', 'c2');

    const result = await controller.list(
      { limit: 20, sort: 'price_asc', brandIds: ['b1', 'b2'], categoryId: 'c1' } as ListProductsQueryDto,
    );

    expect(result.items.map((p) => p.name).sort()).toEqual(['Bark Snack', 'Clior Snack']);
  });

  it('keeps the singular brandId filter working', async () => {
    await addProduct('Bark B', 100, 'b1');
    await addProduct('Clior B', 200, 'b2');

    const result = await controller.list({ limit: 20, sort: 'price_asc', brandId: 'b1' } as ListProductsQueryDto);

    expect(result.items.map((p) => p.name)).toEqual(['Bark B']);
  });

  it('keeps cursor pagination working with only the singular brandId filter', async () => {
    await addProduct('A', 100, 'b1');
    await addProduct('B', 200, 'b2');
    await addProduct('C', 300, 'b1');
    await addProduct('D', 400, 'b1');

    const first = await controller.list({ limit: 2, sort: 'price_asc', brandId: 'b1' } as ListProductsQueryDto);
    expect(first.items.map((p) => p.name)).toEqual(['A', 'C']);
    expect(first.nextCursor).not.toBeNull();

    const second = await controller.list({
      limit: 2,
      sort: 'price_asc',
      brandId: 'b1',
      cursor: first.nextCursor as string,
    } as ListProductsQueryDto);
    expect(second.items.map((p) => p.name)).toEqual(['D']);
  });

  it('rejects a cursor issued for a different multi-selection', async () => {
    await addProduct('A', 100, 'b1');
    await addProduct('B', 200, 'b2');
    await addProduct('C', 300, 'b1');
    await addProduct('D', 400, 'b3');

    const first = await controller.list({ limit: 2, sort: 'price_asc', brandIds: ['b1', 'b2'] } as ListProductsQueryDto);
    expect(first.items.map((p) => p.name)).toEqual(['A', 'B']);
    expect(first.nextCursor).not.toBeNull();

    await expect(
      controller.list({
        limit: 2,
        sort: 'price_asc',
        brandIds: ['b1', 'b3'],
        cursor: first.nextCursor as string,
      } as ListProductsQueryDto),
    ).rejects.toThrow(BadRequestException);
  });

  it('does not invalidate a cursor when the multi-selection is reordered', async () => {
    await addProduct('A', 100, 'b1');
    await addProduct('B', 200, 'b2');
    await addProduct('C', 300, 'b1');
    await addProduct('D', 400, 'b3');

    const first = await controller.list({ limit: 2, sort: 'price_asc', brandIds: ['b1', 'b2'] } as ListProductsQueryDto);
    const second = await controller.list({
      limit: 2,
      sort: 'price_asc',
      brandIds: ['b2', 'b1'],
      cursor: first.nextCursor as string,
    } as ListProductsQueryDto);

    expect(second.items.map((p) => p.name)).toEqual(['C']);
  });
});

describe('ProductController route protection', () => {
  // Mirrors how JwtAuthGuard (APP_GUARD) resolves @Public and how
  // RolesGuard resolves @Roles: handler metadata first, class metadata second.
  const reflector = new Reflector();

  const isPublic = (handler: Function): boolean | undefined =>
    reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [handler, ProductController]);

  it('does not mark the controller class as public', () => {
    // H5(b): a class-level @Public() short-circuits the JwtAuthGuard APP_GUARD,
    // so request.user stays undefined and every admin mutation answers 403.
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, ProductController)).toBeUndefined();
  });

  it('keeps the catalogue reads public', () => {
    expect(isPublic(ProductController.prototype.list)).toBe(true);
    expect(isPublic(ProductController.prototype.get)).toBe(true);
  });

  it('requires authentication and the admin role for every mutation', () => {
    const mutations = ['create', 'update', 'updateStock', 'remove'] as const;

    for (const name of mutations) {
      const handler = ProductController.prototype[name];
      expect(isPublic(handler)).toBeFalsy();
      expect(reflector.getAllAndOverride(AUTH_ROLES_KEY, [handler, ProductController])).toEqual(['admin']);
    }
  });
});
