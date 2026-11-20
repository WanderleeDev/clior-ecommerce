import { TestBed } from '@angular/core/testing';
import { of, type Observable } from 'rxjs';
import { vi } from 'vitest';
import { ViewCategoriesUseCase } from '../../application/view-categories.use-case';
import type { CategoryOption } from '../../domain/ports/out/category-repository.port';
import { CategoriesResource } from './categories.resource';

class FakeCategories {
  list(): Observable<CategoryOption[]> {
    return of([
      { id: 'c1', name: 'Alimento' },
      { id: 'c2', name: 'Snacks' },
    ]);
  }
}

describe('CategoriesResource', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        CategoriesResource,
        { provide: ViewCategoriesUseCase, useValue: new FakeCategories() },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('exposes category options loaded through the usecase', async () => {
    const resource = TestBed.inject(CategoriesResource);
    TestBed.flushEffects();
    await vi.advanceTimersByTimeAsync(0);
    TestBed.flushEffects();

    expect(resource.options()).toEqual([
      { id: 'c1', name: 'Alimento' },
      { id: 'c2', name: 'Snacks' },
    ]);
  });
});
