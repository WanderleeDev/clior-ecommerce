import type { Observable } from 'rxjs';
import type { ProductView } from '../../../application/product-view.model';
import type { ProductListQuery, ProductPage } from '../out/product-repository.port';

export abstract class ViewProductsUsecase {
  abstract view(id: string): Observable<ProductView>;
  abstract list(query: ProductListQuery): Observable<ProductPage>;
}
