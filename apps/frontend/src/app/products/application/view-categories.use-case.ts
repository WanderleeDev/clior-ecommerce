import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ViewCategoriesUsecase } from '../domain/ports/in/view-categories.usecase';
import {
  CategoryRepositoryPort,
  type CategoryOption,
} from '../domain/ports/out/category-repository.port';
import { HttpCategoryAdapter } from '../infrastructure/adapters/http-category.adapter';

@Injectable({ providedIn: 'root' })
export class ViewCategoriesUseCase extends ViewCategoriesUsecase {
  private readonly repo: CategoryRepositoryPort =
    inject(CategoryRepositoryPort, { optional: true }) ?? inject(HttpCategoryAdapter);

  list(): Observable<CategoryOption[]> {
    return this.repo.getAll();
  }
}
