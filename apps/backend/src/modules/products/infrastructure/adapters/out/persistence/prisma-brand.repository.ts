import { Injectable } from '@nestjs/common';
import { BrandRepositoryPort } from '../../../../application/ports/out/brand-repository.port';
import type { Brand } from '../../../../domain/models/brand';
import { PrismaService } from '../../../../../../prisma/prisma.service';

@Injectable()
export class PrismaBrandRepository implements BrandRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Brand[]> {
    const rows = await this.prisma.brand.findMany({ orderBy: { name: 'asc' } });
    return rows.map((brand) => ({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      description: brand.description,
      logoUrl: brand.logoUrl,
    }));
  }
}
