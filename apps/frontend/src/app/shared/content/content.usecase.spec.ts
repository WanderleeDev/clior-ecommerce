import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import {
  CATEGORIES,
  PRODUCTS,
  SHOP_CATEGORIES,
  TESTIMONIALS,
} from '../../products/infrastructure/adapters/mock-product.adapter';
import {
  FAQS,
  TRUST_STATS,
} from '../../products/infrastructure/adapters/home-data.adapter';
import { ContentPort } from './domain/content.port';
import { CONTENT_PORT } from './content.token';
import { ContentUsecase } from './application/content.usecase';

describe('ContentUsecase', () => {
  it('exposes the first eight catalog products through the port', () => {
    const content = TestBed.inject(ContentUsecase);

    expect(content.featured()).toEqual(PRODUCTS.slice(0, 8));
  });

  it('exposes categories, shop categories, testimonials, faqs and trust stats', () => {
    const content = TestBed.inject(ContentUsecase);

    expect(content.categories()).toEqual(CATEGORIES);
    expect(content.shopCategories()).toEqual(SHOP_CATEGORIES);
    expect(content.testimonials()).toEqual(TESTIMONIALS);
    expect(content.faqs()).toEqual(FAQS);
    expect(content.trustStats()).toEqual(TRUST_STATS);
  });

  it('reads all sections from the injected port instead of mock data', () => {
    const fake: ContentPort = {
      products: () => of(PRODUCTS.slice(0, 2)),
      categories: () => of([]),
      shopCategories: () => of([]),
      testimonials: () => of([]),
      faqs: () => of([]),
      trustStats: () => of([]),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: CONTENT_PORT, useValue: fake }],
    });
    const content = TestBed.inject(ContentUsecase);

    expect(content.featured()).toEqual(PRODUCTS.slice(0, 2));
    expect(content.categories()).toEqual([]);
    expect(content.shopCategories()).toEqual([]);
    expect(content.testimonials()).toEqual([]);
    expect(content.faqs()).toEqual([]);
    expect(content.trustStats()).toEqual([]);
  });
});
