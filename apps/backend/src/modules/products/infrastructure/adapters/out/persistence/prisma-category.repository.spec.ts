jest.mock('src/generated/prisma/client', () => ({ PrismaClient: class PrismaClient {} }), {
  virtual: true,
});

import { PrismaCategoryRepository } from './prisma-category.repository';
import type { PrismaService } from '../../../../../../prisma/prisma.service';

describe('PrismaCategoryRepository', () => {
  it('reads the categories table ordered by name ascending', async () => {
    const rows = [
      { id: 'c1', name: 'Alimento', slug: 'alimento' },
      { id: 'c2', name: 'Perros', slug: 'perros' },
    ];
    const findMany = jest.fn().mockResolvedValue(rows);
    const prisma = { category: { findMany } } as unknown as PrismaService;
    const repository = new PrismaCategoryRepository(prisma);

    const result = await repository.findAll();

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
    expect(result).toEqual(rows);
  });
});
