import type { Order } from "@/features/orders/types";
import type { Product } from "@/features/products/types";

export type StaffOrder = Order;

export interface SaleInput {
  price: number;
  startsAt: string;
  endsAt: string;
}

export interface ProductVariantInput {
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  sale: SaleInput | null;
  stock: number;
  isActive: boolean;
}

export interface ProductInput {
  name: string;
  slug?: string;
  description: string;
  price: number;
  sale: SaleInput | null;
  stock: number;
  variants: ProductVariantInput[];
  categories: string[];
  tags: string[];
  isActive: boolean;
}

export interface StaffProduct extends Product {
  isActive: boolean;
}

export interface VoucherInput {
  code: string;
  name: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  scope: "order" | "products" | "categories";
  productIds: string[];
  categoryIds: string[];
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  maxUses: number | null;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
}
