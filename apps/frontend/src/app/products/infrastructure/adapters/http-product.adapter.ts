import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, of, type Observable } from 'rxjs';
import { API_BASE_URL } from '../../../shared/http/api-base-url.token';
import type { Product, Review } from '../../domain/models/product.model';
import {
  type ProductListQuery,
  type ProductPage,
  ProductRepositoryPort,
} from '../../domain/ports/out/product-repository.port';

interface ProductDto {
  id: string;
  name: string;
  priceCents: number;
  imageUrl?: string;
}

interface ProductPageDto {
  items: ProductDto[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
}

function toProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    brand: '',
    name: dto.name,
    price: dto.priceCents / 100,
    rating: 0,
    reviews: 0,
    image: dto.imageUrl ?? '',
    imageAlt: dto.name,
    category: '',
  };
}

@Injectable()
export class HttpProductAdapter extends ProductRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  findPage(query: ProductListQuery): Observable<ProductPage> {
    let params = new HttpParams().set('limit', query.limit).set('sort', query.sort);
    if (query.cursor !== undefined) params = params.set('cursor', query.cursor);
    if (query.categoryId !== undefined) params = params.set('categoryId', query.categoryId);
    if (query.brandId !== undefined) params = params.set('brandId', query.brandId);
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
    return this.http.get<ProductDto>(`${this.baseUrl}/products/${id}`).pipe(map(toProduct));
  }

  getRelated(id: string): Observable<Product[]> {
    return this.findPage({ limit: 9, sort: 'newest' }).pipe(
      map((page) => page.items.filter((product) => product.id !== id).slice(0, 8)),
    );
  }

  getReviews(): Observable<Review[]> {
    return of([]);
  }
}
