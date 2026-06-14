import type { ProductImage } from "@/features/products/types";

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

export interface ReviewListMeta {
  requestId?: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReviewInput {
  rating: number;
  body: string;
}
