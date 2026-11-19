jest.mock('src/generated/prisma/client', () => ({ PrismaClient: class PrismaClient {} }), { virtual: true });
import 'reflect-metadata';
import { ExecutionContext, Injectable, INestApplication } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { CategoryController } from './infrastructure/adapters/in/http/category.controller';
import { CategoryRepositoryPort } from './application/ports/out/category-repository.port';
import { ListCategoriesPort } from './application/ports/in/list-categories.port';
import { ListCategoriesUseCase } from './application/use-cases/list-categories.use-case';
import { PrismaCategoryRepository } from './infrastructure/adapters/out/persistence/prisma-category.repository';
import { IS_PUBLIC_KEY } from '../../shared/infrastructure/http/public.decorator';

@Injectable()
class PublicAwareGuard {
  constructor(private readonly reflector: Reflector) {}
  canActivate(ctx: ExecutionContext) {
    return this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [ctx.getHandler(), ctx.getClass()]) ? true : false;
  }
}
const dbRows = [
  { id: 'c3', name: 'Perros', slug: 'perros' },
  { id: 'c1', name: 'Accesorios', slug: 'accesorios' },
  { id: 'c2', name: 'Alimento', slug: 'alimento' },
];
const findMany = jest.fn(async (args: { orderBy: { name: 'asc' } }) => {
  expect(args).toEqual({ orderBy: { name: 'asc' } });
  return dbRows.slice().sort((a, b) => a.name.localeCompare(b.name, 'en'));
});

describe('US-020 S2 own HTTP probe', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [
        { provide: APP_GUARD, useClass: PublicAwareGuard },
        Reflector,
        { provide: CategoryRepositoryPort,
          useFactory: () => new PrismaCategoryRepository({ category: { findMany } } as never) },
        { provide: ListCategoriesPort, useClass: ListCategoriesUseCase },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterAll(async () => { await app.close(); });

  it('GET /api/categories is 200 without auth, {id,name,slug}[], sorted by name', async () => {
    const res = await request(app.getHttpServer()).get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { id: 'c1', name: 'Accesorios', slug: 'accesorios' },
      { id: 'c2', name: 'Alimento', slug: 'alimento' },
      { id: 'c3', name: 'Perros', slug: 'perros' },
    ]);
    res.body.forEach((row: Record<string, unknown>) =>
      expect(Object.keys(row).sort()).toEqual(['id', 'name', 'slug']));
    expect(findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
  });
});
