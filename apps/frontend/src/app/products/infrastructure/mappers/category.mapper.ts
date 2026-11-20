import type { CategoryOption } from '../../domain/ports/out/category-repository.port';

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
}

export function toCategoryOption(dto: CategoryDto): CategoryOption {
  return { id: dto.id, name: dto.name };
}
