import { inject, Injectable, type Signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { ViewProductsUsecase } from '../../domain/ports/in/view-products.usecase';
import type {
  ProductListQuery,
  ProductPage,
} from '../../domain/ports/out/product-repository.port';
import type { CatalogOption } from '../data/catalog.models';
import { BrandsResource } from '../resources/brands.resource';
import { CategoriesResource } from '../resources/categories.resource';

export {
  CATALOG_COLUMNS,
  CATALOG_COLUMNS_MOBILE,
  CATALOG_COLUMNS_TABLET,
  CATALOG_GAP,
  CATALOG_PAGE_SIZE,
  CATALOG_ROW_HEIGHT,
} from '../data/catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogResource {
  private readonly products = inject(ViewProductsUsecase);
  private readonly brands = inject(BrandsResource);
  private readonly categories = inject(CategoriesResource);

  list(query: ProductListQuery): Observable<ProductPage> {
    return this.products.list(query);
  }

  get brandOptions(): Signal<CatalogOption[]> {
    return this.brands.options;
  }

  get categoryOptions(): Signal<CatalogOption[]> {
    return this.categories.options;
  }
}
