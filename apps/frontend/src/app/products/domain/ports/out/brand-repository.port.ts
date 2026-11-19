import type { Observable } from 'rxjs';
import type { BrandApi } from '../../models/product.model';

export abstract class BrandRepositoryPort {
  abstract getAll(): Observable<BrandApi[]>;
}
