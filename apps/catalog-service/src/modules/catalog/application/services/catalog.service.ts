import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductRepositoryPort, BrandRepositoryPort, CategoryRepositoryPort } from '../ports/out/catalog-repository.port';
import type { ListProductsQuery } from '../../domain/models/catalog';

@Injectable()
export class CatalogService {
  constructor(
    private readonly products: ProductRepositoryPort,
    private readonly brands: BrandRepositoryPort,
    private readonly categories: CategoryRepositoryPort,
  ) {}

  listProducts(query: ListProductsQuery) {
    return this.products.findPage(query);
  }

  async getProduct(idOrSku: string) {
    const product = await this.products.findByIdOrSku(idOrSku);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  listBrands() {
    return this.brands.list();
  }

  listCategories() {
    return this.categories.list();
  }
}