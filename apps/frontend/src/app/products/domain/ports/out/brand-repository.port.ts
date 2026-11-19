import type { Observable } from 'rxjs';
import type { BrandRecord } from '../../models/product.model';

export abstract class BrandRepositoryPort {
  abstract getAll(): Observable<BrandRecord[]>;
}
