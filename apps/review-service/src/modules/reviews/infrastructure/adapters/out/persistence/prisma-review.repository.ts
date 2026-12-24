import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../prisma/prisma.service';
import { ReviewRepositoryPort } from '../../../../application/ports/out/review-repository.port';
import type { Review, ReviewSummary, CreateReviewInput } from '../../../../domain/models/review';

@Injectable()
export class PrismaReviewRepository extends ReviewRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toDomain(row: any): Review {
    return {
      id: row.id, productId: row.productId, userId: row.userId, orderId: row.orderId,
      rating: row.rating, title: row.title, comment: row.comment,
      verifiedPurchase: row.verifiedPurchase, userName: row.userName,
      productName: row.productName, productImageUrl: row.productImageUrl,
      createdAt: row.createdAt, updatedAt: row.updatedAt,
    };
  }

  async listByProduct(productId: string): Promise<Review[]> {
    const rows = await this.prisma.review.findMany({
      where: { productId }, orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async summaryByProduct(productId: string): Promise<ReviewSummary> {
    const agg = await this.prisma.review.aggregate({
      where: { productId }, _avg: { rating: true }, _count: { _all: true },
    });
    return { averageRating: agg._avg.rating ?? 0, count: agg._count._all };
  }

  async findUserReview(productId: string, userId: string): Promise<Review | null> {
    const row = await this.prisma.review.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    return row ? this.toDomain(row) : null;
  }

  async create(input: CreateReviewInput): Promise<Review> {
    const row = await this.prisma.review.create({
      data: {
        productId: input.productId, userId: input.userId, orderId: input.orderId ?? null,
        rating: input.rating, title: input.title ?? null, comment: input.comment ?? null,
        verifiedPurchase: input.verifiedPurchase ?? false,
        userName: input.userName ?? null,
        productName: input.productName ?? null,
        productImageUrl: input.productImageUrl ?? null,
      },
    });
    return this.toDomain(row);
  }
}
