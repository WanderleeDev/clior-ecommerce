import { ConflictException, Injectable } from '@nestjs/common';
import { ReviewRepositoryPort } from '../ports/out/review-repository.port';
import {
  OrderVerificationPort, ProductCatalogPort, IdentityPort,
} from '../ports/out/external-clients.port';
import type { Review, ReviewSummary, CreateReviewInput } from '../../domain/models/review';

@Injectable()
export class ReviewService {
  constructor(
    private readonly reviews: ReviewRepositoryPort,
    private readonly orderVerification: OrderVerificationPort,
    private readonly catalog: ProductCatalogPort,
    private readonly identity: IdentityPort,
  ) {}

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

    // Best-effort cross-service enrichment; never block review creation.
    const [purchase, product, userName] = await Promise.all([
      this.orderVerification.verifyPurchase(input.userId, input.productId)
        .catch(() => ({ purchased: false, orderId: null })),
      this.catalog.getProductSnapshot(input.productId).catch(() => null),
      this.identity.getUserName(input.userId).catch(() => null),
    ]);

    return this.reviews.create({
      ...input,
      orderId: purchase.orderId ?? input.orderId ?? null,
      verifiedPurchase: purchase.purchased,
      userName: userName ?? input.userName ?? null,
      productName: product?.name ?? input.productName ?? null,
      productImageUrl: product?.imageUrl ?? input.productImageUrl ?? null,
    });
  }
}
