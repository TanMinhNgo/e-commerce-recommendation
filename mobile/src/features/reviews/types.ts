import type { ProductImage } from '@/features/shop/types';

export interface Review {
  _id: string;
  productId: string;
  rating: number;
  body: string;
  images: ProductImage[];
  verifiedPurchase: boolean;
  isMine: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewInput {
  rating: number;
  body: string;
}
