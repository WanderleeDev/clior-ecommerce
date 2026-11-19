jest.mock('src/generated/prisma/client', () => ({ PrismaClient: class PrismaClient {} }), { virtual: true });

import { Reflector } from '@nestjs/core';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { IS_PUBLIC_KEY } from '../../../../../../shared/infrastructure/http/public.decorator';
import { CategoryController } from './category.controller';
import { PrismaCategoryRepository } from '../../out/persistence/prisma-category.repository';
import { ListCategoriesUseCase } from '../../../../application/use-cases/list-categories.use-case';

describe('US-020 S2 category endpoint contract', () => {
  it('is a public GET on api/categories', () => {
    expect(Reflect.getMetadata(PATH_METADATA, CategoryController)).toBe('api/categories');
    expect(Reflect.getMetadata(METHOD_METADATA, CategoryController.prototype.list)).toBe(RequestMethod.GET);
    expect(
      new Reflector().getAllAndOverride(IS_PUBLIC_KEY, [CategoryController.prototype.list, CategoryController]),
    ).toBe(true);
  });

  it('returns repository rows unchanged with only id/name/slug', async () => {
    const rows = [
      { id: 'c1', name: 'Alimento', slug: 'alimento' },
      { id: 'c2', name: 'Perros', slug: 'perros' },
    ];
    const controller = new CategoryController(new ListCategoriesUseCase({ findAll: jest.fn().mockResolvedValue(rows) } as never));
    const result = await controller.list();
    expect(result).toEqual(rows);
    expect(Object.keys(result[0]).sort()).toEqual(['id', 'name', 'slug']);
  });

  it('asks Prisma for ascending name order from the categories table', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    await new PrismaCategoryRepository({ category: { findMany } } as never).findAll();
    expect(findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
  });
});
