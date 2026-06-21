export interface CartItem {
  productId: string;
  variantId?: string;
  variantName?: string;
  variantSku?: string;
  name: string;
  slug: string;
  image: string | null;
  unitPrice: number;
  originalUnitPrice: number;
  saleDiscount: number;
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
