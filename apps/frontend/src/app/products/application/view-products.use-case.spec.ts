import { TestBed } from '@angular/core/testing';
import { of, type Observable } from 'rxjs';
import type { Product, Review } from '../domain/models/product.model';
import {
  type ProductListQuery,
  type ProductPage,
  ProductRepositoryPort,
} from '../domain/ports/out/product-repository.port';
import { ProductDomainService } from '../domain/services/product-domain.service';
import { ViewProductsUseCase } from './view-products.use-case';

class FakeRepo extends ProductRepositoryPort {
  page: ProductPage = { items: [], nextCursor: null, prevCursor: null, hasMore: false };
  product: Product = {
    id: 'p1',
    brand: 'B',
    name: 'N',
    price: 10,
    rating: 0,
    reviews: 0,
    image: 'i',
    imageAlt: 'a',
    category: 'c',
    stock: 3,
  };
  reviewsList: Review[] = [];
  lastQuery: ProductListQuery | undefined;

  findPage(query: ProductListQuery): Observable<ProductPage> {
    this.lastQuery = query;
    return of(this.page);
  }

  getById(): Observable<Product> {
    return of(this.product);
  }

  getRelated(): Observable<Product[]> {
    return of([this.product]);
  }

  getReviews(): Observable<Review[]> {
    return of(this.reviewsList);
  }
}

describe('ViewProductsUseCase', () => {
  let repo: FakeRepo;
  let usecase: ViewProductsUseCase;

  beforeEach(() => {
    repo = new FakeRepo();
    TestBed.configureTestingModule({
      providers: [ViewProductsUseCase, ProductDomainService, { provide: ProductRepositoryPort, useValue: repo }],
    });
    usecase = TestBed.inject(ViewProductsUseCase);
  });

  it('list delegates the query to findPage and returns the mapped page', () => {
    repo.page = {
      items: [repo.product],
      nextCursor: 'next',
      prevCursor: 'prev',
      hasMore: true,
    };
    const query: ProductListQuery = { limit: 2, sort: 'price_desc', search: 'arena' };

    let result: ProductPage | undefined;
    usecase.list(query).subscribe((value) => (result = value));

    expect(repo.lastQuery).toEqual(query);
    expect(result).toEqual({
      items: [repo.product],
      nextCursor: 'next',
      prevCursor: 'prev',
      hasMore: true,
    });
  });

  it('list without a query still returns the legacy product-list view shape', () => {
    repo.page = { items: [repo.product], nextCursor: null, prevCursor: null, hasMore: false };

    let result: { products: Product[]; total: number } | undefined;
    usecase.list().subscribe((value) => (result = value));

    expect(result?.products).toEqual([repo.product]);
    expect(result?.total).toBe(1);
  });

  it('view still maps the product detail with related thumbnails', () => {
    let result: { related: Product[]; thumbs: string[]; ctaEnabled: boolean } | undefined;
    usecase.view('p1').subscribe((value) => (result = value));

    expect(result?.related).toEqual([repo.product]);
    expect(result?.thumbs).toEqual(['i']);
    expect(result?.ctaEnabled).toBe(true);
  });

  it('reviews still returns the repository reviews', () => {
    repo.reviewsList = [{ author: 'a', pet: 'p', rating: 5, date: 'd', title: 't', text: 'x', helpful: 1 }];
    let result: Review[] | undefined;
    usecase.reviews('p1').subscribe((value) => (result = value));

    expect(result).toEqual(repo.reviewsList);
  });
});
