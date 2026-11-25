import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { API_BASE_URL } from '../../../shared/http/api-base-url.token';
import type { Product } from '../../domain/models/product.model';
import {
  type ProductListQuery,
  type ProductPage,
  ProductRepositoryPort,
} from '../../domain/ports/out/product-repository.port';
import {
  type ProductDto,
  type ProductPageDto,
  toProduct,
} from '../mappers/product.mapper';

@Injectable()
export class HttpProductAdapter extends ProductRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  findPage(query: ProductListQuery): Observable<ProductPage> {
    let params = new HttpParams().set('limit', query.limit).set('sort', query.sort);
    if (query.cursor !== undefined) params = params.set('cursor', query.cursor);
    if (query.categoryId !== undefined) params = params.set('categoryId', query.categoryId);
    if (query.brandId !== undefined) params = params.set('brandId', query.brandId);
    for (const id of query.brandIds ?? []) params = params.append('brandIds', id);
    for (const id of query.categoryIds ?? []) params = params.append('categoryIds', id);
    if (query.search !== undefined) params = params.set('search', query.search);
    if (query.minPrice !== undefined) params = params.set('minPrice', query.minPrice);
    if (query.maxPrice !== undefined) params = params.set('maxPrice', query.maxPrice);
    if (query.inStock !== undefined) params = params.set('inStock', query.inStock);

    return this.http.get<ProductPageDto>(`${this.baseUrl}/products`, { params }).pipe(
      map((dto) => ({
        items: dto.items.map(toProduct),
        nextCursor: dto.nextCursor,
        prevCursor: dto.prevCursor,
        hasMore: dto.hasMore,
      })),
    );
  }

  getById(id: string): Observable<Product> {
    return this.http
      .get<ProductDto>(`${this.baseUrl}/products/${id}`)
      .pipe(map(toProduct));
  }

  getRelated(id: string): Observable<Product[]> {
    return this.findPage({ limit: 9, sort: 'newest' }).pipe(
      map((page) => page.items.filter((product) => product.id !== id).slice(0, 8)),
    );
  }
}
