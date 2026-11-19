import type { BrandRecord } from '../../domain/models/product.model';

export interface BrandApi {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
}

export function toBrandRecord(dto: BrandApi): BrandRecord {
  return {
    id: dto.id,
    name: dto.name,
    slug: dto.slug,
    description: dto.description,
    logoUrl: dto.logoUrl,
  };
}
