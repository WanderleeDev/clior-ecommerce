import type { Observable } from 'rxjs';
import type { Brand } from '../../models/product.model';

export interface BrandOption {
  id: string;
  name: string;
}

export abstract class ViewBrandsUsecase {
  abstract list(): Observable<Brand[]>;
  abstract options(): Observable<BrandOption[]>;
}
