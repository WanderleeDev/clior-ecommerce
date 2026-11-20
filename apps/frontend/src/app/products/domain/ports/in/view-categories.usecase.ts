import type { Observable } from 'rxjs';
import type { CategoryOption } from '../out/category-repository.port';

export abstract class ViewCategoriesUsecase {
  abstract list(): Observable<CategoryOption[]>;
}
