import type { Review, ReviewSummary, CreateReviewInput } from '../../../domain/models/review';

export abstract class ReviewRepositoryPort {
  abstract listByProduct(productId: string): Promise<Review[]>;
  abstract summaryByProduct(productId: string): Promise<ReviewSummary>;
  abstract create(input: CreateReviewInput): Promise<Review>;
  abstract findUserReview(productId: string, userId: string): Promise<Review | null>;
}
