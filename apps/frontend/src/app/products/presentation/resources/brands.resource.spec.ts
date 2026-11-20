import { TestBed } from '@angular/core/testing';
import { of, type Observable } from 'rxjs';
import { vi } from 'vitest';
import type { Brand } from '../../domain/models/product.model';
import { ViewBrandsUsecase } from '../../domain/ports/in/view-brands.usecase';
import { BrandsResource } from './brands.resource';

class FakeBrands extends ViewBrandsUsecase {
  override list(): Observable<Brand[]> {
    return of([
      { name: 'Clior', description: '', image: '', imageAlt: '', tags: [] },
      { name: 'Bark', description: '', image: '', imageAlt: '', tags: [] },
    ]);
  }

  override options(): Observable<Array<{ id: string; name: string }>> {
    return of([
      { id: 'b1', name: 'Clior' },
      { id: 'b2', name: 'Bark' },
    ]);
  }
}

describe('BrandsResource', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        BrandsResource,
        { provide: ViewBrandsUsecase, useValue: new FakeBrands() },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('exposes brand options loaded through the usecase', async () => {
    const resource = TestBed.inject(BrandsResource);
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    TestBed.flushEffects();

    expect(resource.options()).toEqual([
      { id: 'b1', name: 'Clior' },
      { id: 'b2', name: 'Bark' },
    ]);
  });
});
