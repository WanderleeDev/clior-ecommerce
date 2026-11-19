import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { API_BASE_URL } from '../../../shared/http/api-base-url.token';
import type { BrandRecord } from '../../domain/models/product.model';
import { BrandRepositoryPort } from '../../domain/ports/out/brand-repository.port';
import { type BrandApi, toBrandRecord } from '../mappers/brand.mapper';

@Injectable()
export class HttpBrandAdapter extends BrandRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getAll(): Observable<BrandRecord[]> {
    return this.http
      .get<BrandApi[]>(`${this.baseUrl}/brands`)
      .pipe(map((dtos) => dtos.map(toBrandRecord)));
  }
}
