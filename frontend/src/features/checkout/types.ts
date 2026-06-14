import type { CartItem } from "@/features/cart/types";

export interface ShippingAddress {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CheckoutQuote {
  items: CartItem[];
  originalSubtotal: number;
  productDiscount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  currency: "usd";
  couponCode: string | null;
  voucherCode: string | null;
}

export interface CheckoutResult {
  orderId: string;
  checkoutUrl: string | null;
}
