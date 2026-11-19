import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../shared/http/api-base-url.token';
import type { BrandApi } from '../../domain/models/product.model';
import { BrandRepositoryPort } from '../../domain/ports/out/brand-repository.port';

@Injectable()
export class HttpBrandAdapter extends BrandRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getAll(): Observable<BrandApi[]> {
    return this.http.get<BrandApi[]>(`${this.baseUrl}/brands`);
  }
}
