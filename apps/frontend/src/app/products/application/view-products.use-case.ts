import { Injectable, inject } from '@angular/core';
import { map, type Observable, switchMap } from 'rxjs';
import { ViewProductsUsecase } from '../domain/ports/in/view-products.usecase';
import {
  type ProductListQuery,
  type ProductPage,
  ProductRepositoryPort,
} from '../domain/ports/out/product-repository.port';
import { ProductDomainService } from '../domain/services/product-domain.service';
import type { Product } from '../domain/models/product.model';
import type { Review } from '../domain/models/product.model';
import type { ProductListView, ProductView } from './product-view.model';

@Injectable()
export class ViewProductsUseCase extends ViewProductsUsecase {
  private readonly repo = inject(ProductRepositoryPort);
  private readonly dom = inject(ProductDomainService);

  view(id: string): Observable<ProductView> {
    return this.repo.getById(id).pipe(
      switchMap((p) =>
        this.repo.getRelated(p.id).pipe(map((rel) => this.toProductView(p, rel))),
      ),
    );
  }

  list(): Observable<ProductListView>;
  list(query: ProductListQuery): Observable<ProductPage>;
  list(query?: ProductListQuery): Observable<ProductPage | ProductListView> {
    if (!query) {
      return this.findPage({ limit: 1000, sort: 'newest' }).pipe(
        map((page) => ({
          products: page.items,
          categories: [],
          brands: [],
          total: page.items.length,
        })),
      );
    }
    return this.findPage(query);
  }

  reviews(id: string): Observable<Review[]> {
    return this.repo.getReviews(id);
  }

  private findPage(query: ProductListQuery): Observable<ProductPage> {
    return this.repo.findPage(query).pipe(
      map((page) => ({
        items: page.items.map((product) => ({ ...product })),
        nextCursor: page.nextCursor,
        prevCursor: page.prevCursor,
        hasMore: page.hasMore,
      })),
    );
  }

  private toProductView(product: Product, related: Product[]): ProductView {
    const thumbs = related.slice(0, 3).map((r) => r.image);
    return {
      product,
      related,
      thumbs,
      showDiscount: this.dom.hasDiscount(product),
      savings: this.dom.savings(product),
      ctaEnabled: this.dom.isAvailable(product),
    };
  }
}
