import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { DECORATORS } from '@nestjs/swagger';
import { CategoryController } from './category.controller';
import { CategoryDto } from './category.dto';
import { ListCategoriesPort } from '../../../../application/ports/in/list-categories.port';
import { ListCategoriesUseCase } from '../../../../application/use-cases/list-categories.use-case';
import { CategoryRepositoryPort } from '../../../../application/ports/out/category-repository.port';
import { IS_PUBLIC_KEY } from '../../../../../../shared/infrastructure/http/public.decorator';
import type { Category } from '../../../../domain/models/category';

const orderedCategories: Category[] = [
  { id: 'c1', name: 'Accesorios', slug: 'accesorios' },
  { id: 'c2', name: 'Alimento', slug: 'alimento' },
  { id: 'c3', name: 'Perros', slug: 'perros' },
];

describe('CategoryController', () => {
  let controller: CategoryController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [
        {
          provide: CategoryRepositoryPort,
          useValue: { findAll: jest.fn().mockResolvedValue(orderedCategories) },
        },
        { provide: ListCategoriesPort, useClass: ListCategoriesUseCase },
      ],
    }).compile();

    controller = module.get<CategoryController>(CategoryController);
  });

  it('returns all categories in name-ascending order through the usecase', async () => {
    const result = await controller.list();

    expect(result).toHaveLength(3);
    expect(result.map((category) => category.name)).toEqual([
      'Accesorios',
      'Alimento',
      'Perros',
    ]);
  });

  it('returns only the three-field id/name/slug shape', async () => {
    const result = await controller.list();

    expect(Object.keys(result[0]).sort()).toEqual(['id', 'name', 'slug']);
    expect(result[0]).toEqual({ id: 'c1', name: 'Accesorios', slug: 'accesorios' });
  });
});

describe('CategoryController route metadata', () => {
  const reflector = new Reflector();

  it('exposes GET api/categories', () => {
    expect(Reflect.getMetadata(PATH_METADATA, CategoryController)).toBe('api/categories');
    expect(Reflect.getMetadata(METHOD_METADATA, CategoryController.prototype.list)).toBe(
      RequestMethod.GET,
    );
  });

  it('marks the list handler as public', () => {
    expect(
      reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        CategoryController.prototype.list,
        CategoryController,
      ]),
    ).toBe(true);
  });

  it('documents a 200 response typed as CategoryDto[] under the Categories tag', () => {
    const responses = Reflect.getMetadata(
      DECORATORS.API_RESPONSE,
      CategoryController.prototype.list,
    );

    expect(responses).toEqual({
      200: expect.objectContaining({ isArray: true, type: CategoryDto }),
    });
    expect(Reflect.getMetadata(DECORATORS.API_TAGS, CategoryController)).toEqual([
      'Categories',
    ]);
  });
});
