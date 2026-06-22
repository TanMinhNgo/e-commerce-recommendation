export interface ProductCategory {
  _id: string;
  name: string;
  slug: string;
}

export interface Category extends ProductCategory {
  parentId?: string | null;
}

export interface ProductImage {
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl: string | null;
}

export interface ProductVariant {
  _id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  stock: number;
  isActive: boolean;
  originalPrice?: number;
  effectivePrice?: number;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  variants: ProductVariant[];
  images: ProductImage[];
  categories: ProductCategory[];
  tags: string[];
  originalPrice?: number;
  effectivePrice?: number;
  isOnSale?: boolean;
  discountPercent?: number;
}

export interface ProductListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductPage {
  items: Product[];
  meta: ProductListMeta | null;
}

export interface Voucher {
  _id: string;
  code: string;
  name: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  scope: 'order' | 'products' | 'categories';
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  startsAt: string;
  expiresAt: string;
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'popular';

export interface ProductFilters {
  search?: string;
  category?: string;
  sort?: ProductSort;
}

export type ClientEventType = 'view' | 'click' | 'like' | 'search' | 'addToCart';
