import type { Redis } from "ioredis";
import type { CartStore, StoredCart } from "../../types/cart.js";
import { getCartItemKey } from "../../types/cart.js";
import { AppError } from "../../utils/AppError.js";

const CART_TTL_SECONDS = 60 * 60 * 24 * 7;

export class MemoryCartStore implements CartStore {
  private readonly carts = new Map<string, StoredCart>();

  public async get(key: string): Promise<StoredCart | null> {
    return this.carts.get(key) ?? null;
  }

  public async set(key: string, cart: StoredCart): Promise<void> {
    this.carts.set(key, cart);
  }

  public async delete(key: string): Promise<void> {
    this.carts.delete(key);
  }

  public async merge(
    sourceKey: string,
    targetKey: string,
    maxQuantities: Record<string, number>,
  ): Promise<StoredCart> {
    const source = this.carts.get(sourceKey);
    const target = this.carts.get(targetKey);
    const items = this.combine(source?.items ?? [], target?.items ?? [], maxQuantities);
    const cart = { items, updatedAt: new Date().toISOString() };
    this.carts.set(targetKey, cart);
    this.carts.delete(sourceKey);
    return cart;
  }

  private combine(
    source: StoredCart["items"],
    target: StoredCart["items"],
    maxQuantities: Record<string, number>,
  ): StoredCart["items"] {
    const merged = new Map<string, StoredCart["items"][number]>();
    for (const item of [...target, ...source]) {
      const key = getCartItemKey(item);
      const quantity = (merged.get(key)?.quantity ?? 0) + item.quantity;
      const maxQuantity = maxQuantities[key] ?? 0;
      if (quantity > maxQuantity) {
        throw new AppError(
          409,
          "CART_MERGE_STOCK_CONFLICT",
          "Merged cart quantity exceeds available stock",
          { productId: item.productId, variantId: item.variantId ?? null, maxQuantity },
        );
      }
      merged.set(key, { ...item, quantity });
    }
    return [...merged.values()];
  }
}

export class RedisCartStore implements CartStore {
  public constructor(private readonly client: Redis) {}

  public async get(key: string): Promise<StoredCart | null> {
    const value = await this.client.get(key);
    return value ? (JSON.parse(value) as StoredCart) : null;
  }

  public async set(key: string, cart: StoredCart): Promise<void> {
    await this.client.set(key, JSON.stringify(cart), "EX", CART_TTL_SECONDS);
  }

  public async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  public async merge(
    sourceKey: string,
    targetKey: string,
    maxQuantities: Record<string, number>,
  ): Promise<StoredCart> {
    const result = await this.client.eval(
      `
      local sourceRaw = redis.call("GET", KEYS[1])
      local targetRaw = redis.call("GET", KEYS[2])
      local limits = cjson.decode(ARGV[1])
      local merged = {}
      local order = {}

      local function addItems(raw)
        if not raw then return end
        local cart = cjson.decode(raw)
        for _, item in ipairs(cart.items or {}) do
          local variantId = item.variantId or ""
          local key = item.productId .. ":" .. variantId
          if not merged[key] then
            merged[key] = {
              productId = item.productId,
              variantId = item.variantId,
              quantity = 0
            }
            table.insert(order, key)
          end
          merged[key].quantity = merged[key].quantity + item.quantity
          local maxQuantity = limits[key] or 0
          if merged[key].quantity > maxQuantity then
            return cjson.encode({
              error = "CART_MERGE_STOCK_CONFLICT",
              productId = item.productId,
              variantId = item.variantId,
              maxQuantity = maxQuantity
            })
          end
        end
      end

      local errorResult = addItems(targetRaw)
      if errorResult then return errorResult end
      errorResult = addItems(sourceRaw)
      if errorResult then return errorResult end

      local items = {}
      for _, key in ipairs(order) do
        local item = merged[key]
        if item.variantId == nil then item.variantId = nil end
        table.insert(items, item)
      end
      local cart = { items = items, updatedAt = ARGV[2] }
      local encoded = cjson.encode(cart)
      redis.call("SET", KEYS[2], encoded, "EX", ARGV[3])
      redis.call("DEL", KEYS[1])
      return encoded
      `,
      2,
      sourceKey,
      targetKey,
      JSON.stringify(maxQuantities),
      new Date().toISOString(),
      String(CART_TTL_SECONDS),
    );
    const parsed = JSON.parse(String(result)) as StoredCart & {
      error?: string;
      productId?: string;
      variantId?: string;
      maxQuantity?: number;
    };
    if (parsed.error) {
      throw new AppError(
        409,
        parsed.error,
        "Merged cart quantity exceeds available stock",
        {
          productId: parsed.productId,
          variantId: parsed.variantId ?? null,
          maxQuantity: parsed.maxQuantity,
        },
      );
    }
    return parsed;
  }
}
