import type { Category } from '../../../domain/models/category';

export abstract class ListCategoriesPort {
  abstract execute(): Promise<Category[]>;
}
