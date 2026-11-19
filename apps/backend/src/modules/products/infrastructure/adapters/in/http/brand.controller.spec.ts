import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { DECORATORS } from '@nestjs/swagger';
import { BrandController } from './brand.controller';
import { BrandDto } from './brand.dto';
import { ListBrandsPort } from '../../../../application/ports/in/list-brands.port';
import { ListBrandsUseCase } from '../../../../application/use-cases/list-brands.use-case';
import { BrandRepositoryPort } from '../../../../application/ports/out/brand-repository.port';
import { IS_PUBLIC_KEY } from '../../../../../../shared/infrastructure/http/public.decorator';
import type { Brand } from '../../../../domain/models/brand';

const orderedBrands: Brand[] = [
  { id: 'b1', name: 'Bark', slug: 'bark', description: null, logoUrl: null },
  {
    id: 'b2',
    name: 'Clior',
    slug: 'clior',
    description: 'House brand',
    logoUrl: 'https://example.com/clior.png',
  },
  { id: 'b3', name: "Hill's", slug: 'hills', description: null, logoUrl: null },
];

describe('BrandController', () => {
  let controller: BrandController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BrandController],
      providers: [
        {
          provide: BrandRepositoryPort,
          useValue: { findAll: jest.fn().mockResolvedValue(orderedBrands) },
        },
        { provide: ListBrandsPort, useClass: ListBrandsUseCase },
      ],
    }).compile();

    controller = module.get<BrandController>(BrandController);
  });

  it('returns all brands in name-ascending order through the usecase', async () => {
    const result = await controller.list();

    expect(result).toHaveLength(3);
    expect(result.map((brand) => brand.name)).toEqual(['Bark', 'Clior', "Hill's"]);
  });

  it('returns the full five-field DTO shape including nullable fields', async () => {
    const result = await controller.list();

    expect(Object.keys(result[0]).sort()).toEqual([
      'description',
      'id',
      'logoUrl',
      'name',
      'slug',
    ]);
    expect(result[0]).toEqual({
      id: 'b1',
      name: 'Bark',
      slug: 'bark',
      description: null,
      logoUrl: null,
    });
    expect(result[1].logoUrl).toBe('https://example.com/clior.png');
  });
});

describe('BrandController route metadata', () => {
  const reflector = new Reflector();

  it('exposes GET api/brands', () => {
    expect(Reflect.getMetadata(PATH_METADATA, BrandController)).toBe('api/brands');
    expect(Reflect.getMetadata(METHOD_METADATA, BrandController.prototype.list)).toBe(
      RequestMethod.GET,
    );
  });

  it('marks the list handler as public', () => {
    expect(
      reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        BrandController.prototype.list,
        BrandController,
      ]),
    ).toBe(true);
  });

  it('documents a 200 response typed as BrandDto[] under the Brands tag', () => {
    const responses = Reflect.getMetadata(
      DECORATORS.API_RESPONSE,
      BrandController.prototype.list,
    );

    expect(responses).toEqual({
      200: expect.objectContaining({ isArray: true, type: BrandDto }),
    });
    expect(Reflect.getMetadata(DECORATORS.API_TAGS, BrandController)).toEqual(['Brands']);
  });
});
