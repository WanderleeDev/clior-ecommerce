import { Injectable } from '@nestjs/common';
import { CategoryRepositoryPort } from '../../../../application/ports/out/category-repository.port';
import type { Category } from '../../../../domain/models/category';
import { PrismaService } from '../../../../../../prisma/prisma.service';

@Injectable()
export class PrismaCategoryRepository implements CategoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Category[]> {
    const rows = await this.prisma.category.findMany({ orderBy: { name: 'asc' } });
    return rows.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
    }));
  }
}
