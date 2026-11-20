import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import {
  CATEGORIES,
  PRODUCTS,
  SHOP_CATEGORIES,
  TESTIMONIALS,
} from '../../../products/infrastructure/adapters/mock-product.adapter';
import {
  FAQS,
  TRUST_STATS,
} from '../../../products/infrastructure/adapters/home-data.adapter';
import { ContentPort } from '../domain/content.port';

@Injectable()
export class MockContentAdapter extends ContentPort {
  override products() {
    return of(PRODUCTS);
  }

  override categories() {
    return of(CATEGORIES);
  }

  override shopCategories() {
    return of(SHOP_CATEGORIES);
  }

  override testimonials() {
    return of(TESTIMONIALS);
  }

  override faqs() {
    return of(FAQS);
  }

  override trustStats() {
    return of(TRUST_STATS);
  }
}
