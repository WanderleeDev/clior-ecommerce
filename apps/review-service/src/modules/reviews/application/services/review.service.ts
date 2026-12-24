import { ConflictException, Injectable } from '@nestjs/common';
import { ReviewRepositoryPort } from '../ports/out/review-repository.port';
import type { Review, ReviewSummary, CreateReviewInput } from '../../domain/models/review';

@Injectable()
export class ReviewService {
  constructor(private readonly reviews: ReviewRepositoryPort) {}

  async listForProduct(productId: string): Promise<{ summary: ReviewSummary; items: Review[] }> {
    const [summary, items] = await Promise.all([
      this.reviews.summaryByProduct(productId),
      this.reviews.listByProduct(productId),
    ]);
    return { summary, items };
  }

  async create(input: CreateReviewInput): Promise<Review> {
    const existing = await this.reviews.findUserReview(input.productId, input.userId);
    if (existing) throw new ConflictException('Ya reseñaste este producto');
    return this.reviews.create(input);
  }
}
