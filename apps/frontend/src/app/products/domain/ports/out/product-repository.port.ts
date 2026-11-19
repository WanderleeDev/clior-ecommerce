import type { Observable } from 'rxjs';
import type { Product, Review } from '../../models/product.model';

export interface ProductListQuery {
  limit: number;
  cursor?: string;
  categoryId?: string;
  brandId?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort: 'newest' | 'price_asc' | 'price_desc';
}

export interface ProductPage {
  items: Product[];
  nextCursor: string | null;
  prevCursor: string | null;
  hasMore: boolean;
}

export abstract class ProductRepositoryPort {
  abstract findPage(query: ProductListQuery): Observable<ProductPage>;
  abstract getById(id: string): Observable<Product>;
  abstract getRelated(id: string): Observable<Product[]>;
  abstract getReviews(id: string): Observable<Review[]>;
}
