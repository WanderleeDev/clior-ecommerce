import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { BrandApi } from '../../domain/models/product.model';
import { BrandRepositoryPort } from '../../domain/ports/out/brand-repository.port';
import { HttpBrandAdapter } from './http-brand.adapter';

describe('HttpBrandAdapter', () => {
  let adapter: BrandRepositoryPort;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BrandRepositoryPort, useClass: HttpBrandAdapter },
      ],
    });
    adapter = TestBed.inject(BrandRepositoryPort);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('fetches brands from the proxied API as a public GET', () => {
    let result: BrandApi[] | undefined;
    adapter.getAll().subscribe((value) => (result = value));

    const request = http.expectOne('/api/brands');
    expect(request.request.method).toBe('GET');

    const payload: BrandApi[] = [
      {
        id: '1',
        name: 'Clior',
        slug: 'clior',
        description: 'Marca propia',
        logoUrl: '/logos/clior.png',
      },
    ];
    request.flush(payload);
    expect(result).toEqual(payload);
  });
});
