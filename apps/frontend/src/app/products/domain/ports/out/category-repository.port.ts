import type { Observable } from 'rxjs';

export interface CategoryOption {
  id: string;
  name: string;
}

export abstract class CategoryRepositoryPort {
  abstract getAll(): Observable<CategoryOption[]>;
}
