import { TestBed } from '@angular/core/testing';
import { of, type Observable } from 'rxjs';
import type { Brand, BrandRecord } from '../domain/models/product.model';
import { BrandRepositoryPort } from '../domain/ports/out/brand-repository.port';
import { ViewBrandsUseCase } from './view-brands.use-case';

class FakeRepo extends BrandRepositoryPort {
  brands: BrandRecord[] = [];

  override getAll(): Observable<BrandRecord[]> {
    return of(this.brands);
  }
}

const records: BrandRecord[] = [
  {
    id: '1',
    name: "Hill's",
    slug: 'hills',
    description: 'Nutrición con respaldo científico',
    logoUrl: '/logos/hills.png',
  },
];

describe('ViewBrandsUseCase', () => {
  let repo: FakeRepo;
  let usecase: ViewBrandsUseCase;

  beforeEach(() => {
    repo = new FakeRepo();
    repo.brands = records;
    TestBed.configureTestingModule({
      providers: [ViewBrandsUseCase, { provide: BrandRepositoryPort, useValue: repo }],
    });
    usecase = TestBed.inject(ViewBrandsUseCase);
  });

  it('maps brand records into the view model', () => {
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

  it('exposes brand id/name pairs for filter options', () => {
    let result: Array<{ id: string; name: string }> | undefined;
    usecase.options().subscribe((value) => (result = value));

    expect(result).toEqual([{ id: '1', name: "Hill's" }]);
  });
});
