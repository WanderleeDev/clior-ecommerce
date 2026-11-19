import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { ViewCategoriesUsecase } from '../domain/ports/in/view-categories.usecase';
import {
  CategoryRepositoryPort,
  type CategoryOption,
} from '../domain/ports/out/category-repository.port';

@Injectable({ providedIn: 'root' })
export class ViewCategoriesUseCase extends ViewCategoriesUsecase {
  private readonly repo = inject(CategoryRepositoryPort);

  list(): Observable<CategoryOption[]> {
    return this.repo.getAll();
  }
}
