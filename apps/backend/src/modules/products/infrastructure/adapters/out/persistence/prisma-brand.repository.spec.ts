jest.mock('src/generated/prisma/client', () => ({ PrismaClient: class PrismaClient {} }), {
  virtual: true,
});

import { PrismaBrandRepository } from './prisma-brand.repository';
import type { PrismaService } from '../../../../../../prisma/prisma.service';

describe('PrismaBrandRepository', () => {
  it('reads the brands table ordered by name ascending', async () => {
    const rows = [
      { id: 'b1', name: 'Bark', slug: 'bark', description: null, logoUrl: null },
      {
        id: 'b2',
        name: 'Clior',
        slug: 'clior',
        description: 'House brand',
        logoUrl: 'https://example.com/clior.png',
      },
    ];
    const findMany = jest.fn().mockResolvedValue(rows);
    const prisma = { brand: { findMany } } as unknown as PrismaService;
    const repository = new PrismaBrandRepository(prisma);

    const result = await repository.findAll();

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
    expect(result).toEqual(rows);
  });
});
