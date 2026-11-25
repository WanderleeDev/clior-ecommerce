jest.mock('src/generated/prisma/client', () => ({ PrismaClient: class PrismaClient {} }), { virtual: true });

import type { ListProductsQuery } from '../../../../application/types/product.types';
import type { PrismaService } from '../../../../../../prisma/prisma.service';
import { PrismaProductRepository } from './prisma-product.repository';

const query = (extra: Record<string, unknown> = {}): ListProductsQuery =>
  ({ limit: 20, sort: 'newest', ...extra }) as ListProductsQuery;

describe('PrismaProductRepository multi-select filters (S3/S4)', () => {
  const findMany = jest.fn().mockResolvedValue([]);
  const repository = new PrismaProductRepository({ product: { findMany } } as unknown as PrismaService);

  beforeEach(() => {
    findMany.mockClear();
  });

  it('maps brandIds to an in filter', async () => {
    await repository.findPage(query({ brandIds: ['b1', 'b2'] }));

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ brandId: { in: ['b1', 'b2'] } }),
    );
  });

  it('maps categoryIds to an in filter', async () => {
    await repository.findPage(query({ categoryIds: ['c1', 'c2'] }));

    expect(findMany.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ categoryId: { in: ['c1', 'c2'] } }),
    );
  });

  it('combines plural brands with a singular category across facets', async () => {
    await repository.findPage(query({ brandIds: ['b1', 'b2'], categoryId: 'c1' }));

    expect(findMany.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ brandId: { in: ['b1', 'b2'] }, categoryId: 'c1' }),
    );
  });

  it('combines a singular brand with plural categories across facets', async () => {
    await repository.findPage(query({ brandId: 'b1', categoryIds: ['c1', 'c2'] }));

    expect(findMany.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ brandId: 'b1', categoryId: { in: ['c1', 'c2'] } }),
    );
  });

  it('keeps singular-only filters as scalar equality', async () => {
    await repository.findPage(query({ brandId: 'b1', categoryId: 'c1' }));

    expect(findMany.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ brandId: 'b1', categoryId: 'c1' }),
    );
  });
});
