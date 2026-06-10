export interface StoredCartItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface StoredCart {
  items: StoredCartItem[];
  updatedAt: string;
}

export interface CartStore {
  get(key: string): Promise<StoredCart | null>;
  set(key: string, cart: StoredCart): Promise<void>;
  delete(key: string): Promise<void>;
  merge(
    sourceKey: string,
    targetKey: string,
    maxQuantities: Record<string, number>,
  ): Promise<StoredCart>;
}

export const getCartItemKey = (item: Pick<StoredCartItem, "productId" | "variantId">) =>
  `${item.productId}:${item.variantId ?? ""}`;
