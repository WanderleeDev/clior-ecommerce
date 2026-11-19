jest.mock('src/generated/prisma/client', () => ({ PrismaClient: class PrismaClient {} }), { virtual: true });

import { Reflector } from '@nestjs/core';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { IS_PUBLIC_KEY } from '../../../../../../shared/infrastructure/http/public.decorator';
import { BrandController } from './brand.controller';
import { PrismaBrandRepository } from '../../out/persistence/prisma-brand.repository';
import { ListBrandsUseCase } from '../../../../application/use-cases/list-brands.use-case';

describe('US-007 S1/S5 brand endpoint contract', () => {
  it('is a public GET on api/brands', () => {
    expect(Reflect.getMetadata(PATH_METADATA, BrandController)).toBe('api/brands');
    expect(Reflect.getMetadata(METHOD_METADATA, BrandController.prototype.list)).toBe(RequestMethod.GET);
    expect(
      new Reflector().getAllAndOverride(IS_PUBLIC_KEY, [BrandController.prototype.list, BrandController]),
    ).toBe(true);
  });

  it('returns repository rows unchanged, preserving null optional fields', async () => {
    const rows = [
      { id: 'b1', name: 'Bark', slug: 'bark', description: null, logoUrl: null },
      { id: 'b2', name: "Hill's", slug: 'hills', description: 'x', logoUrl: 'https://e/x.png' },
    ];
    const controller = new BrandController(new ListBrandsUseCase({ findAll: jest.fn().mockResolvedValue(rows) } as never));
    const result = await controller.list();
    expect(result).toEqual(rows);
    expect(Object.keys(result[0]).sort()).toEqual(['description', 'id', 'logoUrl', 'name', 'slug']);
  });

  it('asks Prisma for ascending name order', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    await new PrismaBrandRepository({ brand: { findMany } } as never).findAll();
    expect(findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
  });
});
