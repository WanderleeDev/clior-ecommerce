export interface Review {
  id: string;
  productId: string;
  userId: string;
  orderId: string | null;
  rating: number;
  title: string | null;
  comment: string | null;
  verifiedPurchase: boolean;
  userName: string | null;
  productName: string | null;
  productImageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewSummary {
  averageRating: number;
  count: number;
}

export interface CreateReviewInput {
  productId: string;
  userId: string;
  orderId?: string | null;
  rating: number;
  title?: string | null;
  comment?: string | null;
  verifiedPurchase?: boolean;
  userName?: string | null;
  productName?: string | null;
  productImageUrl?: string | null;
}
