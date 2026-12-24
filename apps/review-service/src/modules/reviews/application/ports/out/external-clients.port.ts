export interface PurchaseVerification {
  purchased: boolean;
  orderId: string | null;
}

export interface ProductSnapshot {
  name: string;
  imageUrl: string | null;
}

export abstract class OrderVerificationPort {
  abstract verifyPurchase(userId: string, productId: string): Promise<PurchaseVerification>;
}

export abstract class ProductCatalogPort {
  abstract getProductSnapshot(productId: string): Promise<ProductSnapshot | null>;
}

export abstract class IdentityPort {
  abstract getUserName(userId: string): Promise<string | null>;
}
