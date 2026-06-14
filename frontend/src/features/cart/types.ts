export interface CartItem {
  productId: string;
  variantId?: string;
  variantName?: string;
  variantSku?: string;
  variantAttributes?: Record<string, string>;
  categoryIds: string[];
  name: string;
  slug: string;
  image: string | null;
  unitPrice: number;
  originalUnitPrice: number;
  saleDiscount: number;
  isOnSale: boolean;
  discountPercent: number;
  stock: number;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  key: string;
  items: CartItem[];
  subtotal: number;
  itemCount: number;
  updatedAt: string;
}

export const emptyCart = (): Cart => ({
  key: "",
  items: [],
  subtotal: 0,
  itemCount: 0,
  updatedAt: new Date().toISOString(),
});
