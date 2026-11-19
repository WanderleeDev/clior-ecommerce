import { Injectable } from '@nestjs/common';
import { CategoryRepositoryPort } from '../ports/out/category-repository.port';
import { ListCategoriesPort } from '../ports/in/list-categories.port';
import type { Category } from '../../domain/models/category';

@Injectable()
export class ListCategoriesUseCase extends ListCategoriesPort {
  constructor(private readonly repository: CategoryRepositoryPort) {
    super();
  }

  async execute(): Promise<Category[]> {
    return this.repository.findAll();
  }
}
