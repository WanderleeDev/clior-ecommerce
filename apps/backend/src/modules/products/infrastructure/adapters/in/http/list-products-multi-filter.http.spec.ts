jest.mock('src/generated/prisma/client', () => ({ PrismaClient: class PrismaClient {} }), { virtual: true });
import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import request from 'supertest';
import { ProductController } from './product.controller';
import { ListProductsQueryDto } from './list-products-query.dto';
import { ListProductsPort } from '../../../../application/ports/in/list-products.port';
import { GetProductPort } from '../../../../application/ports/in/get-product.port';
import { CreateProductPort } from '../../../../application/ports/in/create-product.port';
import { DeleteProductPort, UpdateProductPort, UpdateStockPort } from '../../../../application/ports/in/manage-products.port';

const emptyPage = { items: [], nextCursor: null, prevCursor: null, hasMore: false };

describe('GET /api/products multi-select query contract (S3/S4)', () => {
  let app: INestApplication;
  let execute: jest.Mock;

  beforeAll(async () => {
    execute = jest.fn().mockResolvedValue(emptyPage);
    const noop = { execute: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        { provide: ListProductsPort, useValue: { execute } },
        { provide: GetProductPort, useValue: noop },
        { provide: CreateProductPort, useValue: noop },
        { provide: UpdateProductPort, useValue: noop },
        { provide: UpdateStockPort, useValue: noop },
        { provide: DeleteProductPort, useValue: noop },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    execute.mockClear();
  });

  it('maps repeated brandIds params into a string array', async () => {
    const res = await request(app.getHttpServer()).get('/api/products?brandIds=b1&brandIds=b2');

    expect(res.status).toBe(200);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][0]).toMatchObject({ brandIds: ['b1', 'b2'] });
  });

  it('maps a single brandIds/categoryIds param into a one-element array', async () => {
    const res = await request(app.getHttpServer()).get('/api/products?brandIds=b1&categoryIds=c1');

    expect(res.status).toBe(200);
    expect(execute.mock.calls[0][0]).toMatchObject({ brandIds: ['b1'], categoryIds: ['c1'] });
  });

  it('maps repeated categoryIds params into a string array', async () => {
    const res = await request(app.getHttpServer()).get('/api/products?categoryIds=c1&categoryIds=c2');

    expect(res.status).toBe(200);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][0]).toMatchObject({ categoryIds: ['c1', 'c2'] });
  });

  it('maps plural and singular filters together without dropping either', async () => {
    const res = await request(app.getHttpServer()).get(
      '/api/products?brandIds=b1&brandIds=b2&brandId=legacy-b&categoryIds=c1&categoryIds=c2&categoryId=legacy-c',
    );

    expect(res.status).toBe(200);
    expect(execute.mock.calls[0][0]).toMatchObject({
      brandIds: ['b1', 'b2'],
      brandId: 'legacy-b',
      categoryIds: ['c1', 'c2'],
      categoryId: 'legacy-c',
    });
  });

  it('keeps the singular brandId param working on its own', async () => {
    const res = await request(app.getHttpServer()).get('/api/products?brandId=b1');

    expect(res.status).toBe(200);
    expect(execute.mock.calls[0][0]).toMatchObject({ brandId: 'b1' });
    expect(execute.mock.calls[0][0].brandIds).toBeUndefined();
  });

  it('rejects a non-string member in the brandIds array at DTO validation', async () => {
    const dto = plainToInstance(ListProductsQueryDto, {
      limit: 20,
      sort: 'newest',
      brandIds: ['b1', 42],
    });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'brandIds')).toBe(true);
  });

  it('rejects a non-string member in the categoryIds array at DTO validation', async () => {
    const dto = plainToInstance(ListProductsQueryDto, {
      limit: 20,
      sort: 'newest',
      categoryIds: ['c1', { id: 'c2' }],
    });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'categoryIds')).toBe(true);
  });
});
