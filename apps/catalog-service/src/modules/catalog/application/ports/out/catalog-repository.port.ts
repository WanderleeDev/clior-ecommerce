import type { Brand, Category, ListProductsQuery, Page, Product } from '../../../domain/models/catalog';

export abstract class ProductRepositoryPort {
  abstract findPage(query: ListProductsQuery): Promise<Page<Product>>;
  abstract findByIdOrSku(idOrSku: string): Promise<Product | null>;
}

export abstract class BrandRepositoryPort {
  abstract list(): Promise<Brand[]>;
}

export abstract class CategoryRepositoryPort {
  abstract list(): Promise<Category[]>;
}