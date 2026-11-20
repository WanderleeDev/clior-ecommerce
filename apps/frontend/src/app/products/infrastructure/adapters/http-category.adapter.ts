import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { API_BASE_URL } from '../../../shared/http/api-base-url.token';
import type { CategoryOption } from '../../domain/ports/out/category-repository.port';
import { CategoryRepositoryPort } from '../../domain/ports/out/category-repository.port';
import { type CategoryDto, toCategoryOption } from '../mappers/category.mapper';

@Injectable({ providedIn: 'root' })
export class HttpCategoryAdapter extends CategoryRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getAll(): Observable<CategoryOption[]> {
    return this.http
      .get<CategoryDto[]>(`${this.baseUrl}/categories`)
      .pipe(map((dtos) => dtos.map(toCategoryOption)));
  }
}
