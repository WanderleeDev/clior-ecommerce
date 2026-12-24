import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '@nestjs/authentication';
import { ReviewService } from '../../../../application/services/review.service';
import { createReviewSchema, type CreateReviewDto } from './review.schemas';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List reviews + rating summary for a product' })
  list(@Query('productId') productId: string) {
    return this.reviews.listForProduct(productId);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Create a review for a product (one per user/product)' })
  create(
    @Body({ schema: createReviewSchema }) body: CreateReviewDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.reviews.create({ ...body, userId: user.id });
  }
}
