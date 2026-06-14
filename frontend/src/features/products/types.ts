export interface ProductCategory {
  _id: string;
  name: string;
  slug: string;
}

export interface ProductImage {
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
}

export interface ProductSale {
  price: number;
  startsAt: string;
  endsAt: string;
}

export interface ProductVariant {
  _id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  sale: ProductSale | null;
  stock: number;
  isActive: boolean;
  originalPrice?: number;
  effectivePrice?: number;
  isOnSale?: boolean;
  discountPercent?: number;
}

export interface RecommendationContext {
  score: number;
  reasons: string[];
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  sale: ProductSale | null;
  stock: number;
  variants: ProductVariant[];
  images: ProductImage[];
  categories: ProductCategory[];
  tags: string[];
  popularityScore: number;
  originalPrice?: number;
  effectivePrice?: number;
  isOnSale?: boolean;
  discountPercent?: number;
  recommendation?: RecommendationContext;
}

export interface ProductListMeta {
  requestId?: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  parentId?: string | null;
}

export interface Voucher {
  _id: string;
  code: string;
  name: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  scope: "order" | "products" | "categories";
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  startsAt: string;
  expiresAt: string;
}

export type ProductSort = "newest" | "price_asc" | "price_desc" | "popular";

export interface ProductFilters {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
}
