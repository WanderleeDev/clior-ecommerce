import type { Observable } from 'rxjs';
import type {
  Category,
  FaqItem,
  Product,
  Testimonial,
} from '../../../products/domain/models/product.model';

export interface TrustStat {
  readonly value: string;
  readonly suffix: string;
  readonly label: string;
}

export abstract class ContentPort {
  abstract products(): Observable<readonly Product[]>;
  abstract categories(): Observable<readonly Category[]>;
  abstract shopCategories(): Observable<readonly Category[]>;
  abstract testimonials(): Observable<readonly Testimonial[]>;
  abstract faqs(): Observable<readonly FaqItem[]>;
  abstract trustStats(): Observable<readonly TrustStat[]>;
}
