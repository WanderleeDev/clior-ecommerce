import type { Observable } from 'rxjs';
import type { ProductListView, ProductView } from '../../../application/product-view.model';
import type { ProductListQuery, ProductPage } from '../out/product-repository.port';
import type { Review } from '../../models/product.model';

export abstract class ViewProductsUsecase {
  abstract view(id: string): Observable<ProductView>;
  abstract list(): Observable<ProductListView>;
  abstract list(query: ProductListQuery): Observable<ProductPage>;
  abstract reviews(id: string): Observable<Review[]>;
}
