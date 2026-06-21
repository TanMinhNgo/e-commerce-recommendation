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

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'popular';

export interface ProductFilters {
  search?: string;
  sort?: ProductSort;
}
