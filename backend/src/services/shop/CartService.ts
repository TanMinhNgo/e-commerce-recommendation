import { Product } from "../../models/shop/Product.js";
import { getCartItemKey, type CartStore, type StoredCart } from "../../types/cart.js";
import type { CartIdentity, CartItemInput } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import type { EventService } from "../recommendations/EventService.js";
import { resolvePrice } from "../../utils/pricing.js";

export interface HydratedCartItem {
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

export interface HydratedCart {
  key: string;
  items: HydratedCartItem[];
  subtotal: number;
  itemCount: number;
  updatedAt: string;
}

export class CartService {
  public constructor(
    private readonly store: CartStore,
    private readonly eventService: EventService,
    private readonly productModel = Product,
  ) {}

  /** Resolves the stable cart cache key for an authenticated user or guest session. */
  public getKey(identity: CartIdentity): string {
    return `cart:${identity.userId ?? identity.sessionId}`;
  }

  /** Returns the cart with live product price and stock data. */
  public async get(identity: CartIdentity): Promise<HydratedCart> {
    const key = this.getKey(identity);
    const stored = (await this.store.get(key)) ?? { items: [], updatedAt: new Date().toISOString() };
    if (stored.items.length === 0) {
      return { key, items: [], subtotal: 0, itemCount: 0, updatedAt: stored.updatedAt };
    }

    const products = await this.productModel
      .find({ _id: { $in: stored.items.map((item) => item.productId) }, isActive: true })
      .select("name slug images price sale stock variants categories")
      .lean()
      .exec();
    const productById = new Map(products.map((product) => [String(product._id), product]));

    const items = stored.items.flatMap<HydratedCartItem>((item) => {
      const product = productById.get(item.productId);
      if (!product) {
        return [];
      }
      const variant = item.variantId
        ? product.variants.find((candidate) => String(candidate._id) === item.variantId)
        : undefined;
      if ((product.variants.length > 0 && !variant) || (variant && !variant.isActive)) {
        return [];
      }
      const pricing = resolvePrice(
        variant?.price ?? product.price,
        variant?.sale ?? product.sale,
      );
      const unitPrice = pricing.effectivePrice;
      const stock = variant?.stock ?? product.stock;
      return [{
        productId: item.productId,
        ...(variant
          ? {
              variantId: String(variant._id),
              variantName: variant.name,
              variantSku: variant.sku,
              variantAttributes: { ...variant.attributes },
            }
          : {}),
        categoryIds: product.categories.map(String),
        name: product.name,
        slug: product.slug,
        image: product.images[0]?.url ?? null,
        unitPrice,
        originalUnitPrice: pricing.originalPrice,
        saleDiscount: pricing.originalPrice - pricing.effectivePrice,
        isOnSale: pricing.isOnSale,
        discountPercent: pricing.discountPercent,
        stock,
        quantity: item.quantity,
        lineTotal: unitPrice * item.quantity,
      }];
    });

    if (items.length !== stored.items.length) {
      await this.persist(
        key,
        items.map(({ productId, variantId, quantity }) => ({
          productId,
          ...(variantId ? { variantId } : {}),
          quantity,
        })),
      );
    }

    return {
      key,
      items,
      subtotal: items.reduce((total, item) => total + item.lineTotal, 0),
      itemCount: items.reduce((total, item) => total + item.quantity, 0),
      updatedAt: stored.updatedAt,
    };
  }

  /** Adds a product to the cart and emits the recommendation behavior signal. */
  public async add(identity: CartIdentity, input: CartItemInput): Promise<HydratedCart> {
    const product = await this.productModel
      .findOne({ _id: input.productId, isActive: true })
      .select("stock variants")
      .lean()
      .exec();
    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }

    const key = this.getKey(identity);
    const stored = (await this.store.get(key)) ?? { items: [], updatedAt: new Date().toISOString() };
    const variant = input.variantId
      ? product.variants.find((candidate) => String(candidate._id) === input.variantId)
      : undefined;
    if (product.variants.length > 0 && !input.variantId) {
      throw new AppError(400, "VARIANT_REQUIRED", "A variant must be selected");
    }
    if (input.variantId && (!variant || !variant.isActive)) {
      throw new AppError(404, "VARIANT_NOT_FOUND", "Product variant not found");
    }
    const availableStock = variant?.stock ?? product.stock;
    const existing = stored.items.find(
      (item) => item.productId === input.productId && item.variantId === input.variantId,
    );
    const quantity = (existing?.quantity ?? 0) + input.quantity;
    if (quantity > availableStock) {
      throw new AppError(409, "INSUFFICIENT_STOCK", "Requested quantity exceeds available stock");
    }

    const items = existing
      ? stored.items.map((item) =>
          item.productId === input.productId && item.variantId === input.variantId
            ? { ...item, quantity }
            : item,
        )
      : [
          ...stored.items,
          {
            productId: input.productId,
            ...(input.variantId ? { variantId: input.variantId } : {}),
            quantity: input.quantity,
          },
        ];
    await this.persist(key, items);
    this.eventService.ingestAsync(
      {
        ...identity,
        type: "addToCart",
        productId: input.productId,
        metadata: { quantity: input.quantity },
      },
      () => undefined,
    );
    return this.get(identity);
  }

  /** Replaces an item's quantity, or removes it when quantity is zero. */
  public async update(
    identity: CartIdentity,
    productId: string,
    variantId: string | undefined,
    quantity: number,
  ): Promise<HydratedCart> {
    const key = this.getKey(identity);
    const stored = await this.store.get(key);
    const matches = (item: StoredCart["items"][number]) =>
      item.productId === productId && item.variantId === variantId;
    if (!stored?.items.some(matches)) {
      throw new AppError(404, "CART_ITEM_NOT_FOUND", "Cart item not found");
    }
    if (quantity > 0) {
      const product = await this.productModel
        .findById(productId)
        .select("stock variants")
        .lean()
        .exec();
      const variant = variantId
        ? product?.variants.find((candidate) => String(candidate._id) === variantId)
        : undefined;
      const stock = variant?.stock ?? (product?.variants.length ? -1 : product?.stock);
      const variantUnavailable = Boolean(variantId && (!variant || !variant.isActive));
      const variantRequired = Boolean(product && product.variants.length > 0 && !variantId);
      if (
        !product ||
        variantRequired ||
        variantUnavailable ||
        stock === undefined ||
        stock < quantity
      ) {
        throw new AppError(409, "INSUFFICIENT_STOCK", "Requested quantity exceeds available stock");
      }
    }
    const items =
      quantity === 0
        ? stored.items.filter((item) => !matches(item))
        : stored.items.map((item) => (matches(item) ? { ...item, quantity } : item));
    await this.persist(key, items);
    return this.get(identity);
  }

  /** Removes all items from a cart. */
  public async clear(identity: CartIdentity): Promise<void> {
    await this.store.delete(this.getKey(identity));
  }

  /** Moves a guest cart into the authenticated user's cart after sign-in. */
  public async mergeGuestCart(userId: string, sessionId: string): Promise<HydratedCart> {
    const guestKey = this.getKey({ sessionId });
    const userKey = this.getKey({ userId });
    const guestCart = await this.store.get(guestKey);
    if (!guestCart || guestCart.items.length === 0) {
      return this.get({ userId });
    }
    const userCart = await this.store.get(userKey);
    const allItems = [...(userCart?.items ?? []), ...guestCart.items];
    const products = await this.productModel
      .find({ _id: { $in: allItems.map((item) => item.productId) }, isActive: true })
      .select("stock variants")
      .lean()
      .exec();
    const productsById = new Map(products.map((product) => [String(product._id), product]));
    const maxQuantities: Record<string, number> = {};
    for (const item of allItems) {
      const product = productsById.get(item.productId);
      const variant = item.variantId
        ? product?.variants.find((candidate) => String(candidate._id) === item.variantId)
        : undefined;
      maxQuantities[getCartItemKey(item)] =
        variant?.isActive
          ? variant.stock
          : product && product.variants.length === 0
            ? product.stock
            : 0;
    }
    await this.store.merge(guestKey, userKey, maxQuantities);
    return this.get({ userId });
  }

  private async persist(key: string, items: StoredCart["items"]): Promise<void> {
    await this.store.set(key, { items, updatedAt: new Date().toISOString() });
  }
}
