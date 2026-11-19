import { Injectable, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ViewBrandsUsecase, type BrandOption } from '../domain/ports/in/view-brands.usecase';
import { BrandRepositoryPort } from '../domain/ports/out/brand-repository.port';
import type { Brand } from '../domain/models/product.model';

@Injectable()
export class ViewBrandsUseCase extends ViewBrandsUsecase {
  private readonly repo = inject(BrandRepositoryPort);

  list(): Observable<Brand[]> {
    return this.repo
      .getAll()
      .pipe(
        map((brands) =>
          brands.map(
            (brand): Brand => ({
              name: brand.name,
              description: brand.description ?? '',
              image: brand.logoUrl ?? '',
              imageAlt: 'Logo de ' + brand.name,
              tags: [],
            }),
          ),
        ),
      );
  }

  options(): Observable<BrandOption[]> {
    return this.repo
      .getAll()
      .pipe(map((brands) => brands.map(({ id, name }) => ({ id, name }))));
  }
}
