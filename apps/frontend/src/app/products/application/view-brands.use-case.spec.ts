import { TestBed } from '@angular/core/testing';
import { of, type Observable } from 'rxjs';
import type { Brand, BrandApi } from '../domain/models/product.model';
import { BrandRepositoryPort } from '../domain/ports/out/brand-repository.port';
import { ViewBrandsUseCase } from './view-brands.use-case';

class FakeRepo extends BrandRepositoryPort {
  brands: BrandApi[] = [];

  override getAll(): Observable<BrandApi[]> {
    return of(this.brands);
  }
}

describe('ViewBrandsUseCase', () => {
  it('maps API brands into the view model', () => {
    const repo = new FakeRepo();
    repo.brands = [
      {
        id: '1',
        name: "Hill's",
        slug: 'hills',
        description: 'Nutrición con respaldo científico',
        logoUrl: '/logos/hills.png',
      },
    ];
    TestBed.configureTestingModule({
      providers: [ViewBrandsUseCase, { provide: BrandRepositoryPort, useValue: repo }],
    });
    const usecase = TestBed.inject(ViewBrandsUseCase);

    let result: Brand[] | undefined;
    usecase.list().subscribe((value) => (result = value));

    expect(result).toEqual([
      {
        name: "Hill's",
        description: 'Nutrición con respaldo científico',
        image: '/logos/hills.png',
        imageAlt: "Logo de Hill's",
        tags: [],
      },
    ]);
  });
});
