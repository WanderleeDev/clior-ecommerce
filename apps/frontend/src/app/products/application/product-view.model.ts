import type { Brand, Category, Product, Testimonial } from '../domain/models/product.model';

export const PRODUCT_VIEW_DEFAULTS = {
  brand: '',
  rating: 0,
  reviews: 0,
  category: '',
} as const;

export interface ProductView {
  product: Product;
  related: Product[];
  thumbs: string[];
  showDiscount: boolean;
  savings: number | null;
  ctaEnabled: boolean;
}

export { type Brand, type Category, type Product, type Testimonial };
