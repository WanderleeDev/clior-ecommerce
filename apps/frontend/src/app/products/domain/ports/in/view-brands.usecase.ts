import type { Observable } from 'rxjs';
import type { Brand } from '../../models/product.model';

export abstract class ViewBrandsUsecase {
  abstract list(): Observable<Brand[]>;
}
