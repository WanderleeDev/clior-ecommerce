import type { Category } from '../../../domain/models/category';

export abstract class CategoryRepositoryPort {
  abstract findAll(): Promise<Category[]>;
}
