import { describe, expect, it } from "vitest";
import { MemoryCartStore } from "./cartStores.js";

describe("MemoryCartStore", () => {
  it("stores and clears a cart snapshot", async () => {
    const store = new MemoryCartStore();
    const cart = {
      items: [{ productId: "507f1f77bcf86cd799439011", quantity: 2 }],
      updatedAt: "2026-06-07T00:00:00.000Z",
    };

    await store.set("cart:guest", cart);
    expect(await store.get("cart:guest")).toEqual(cart);

    await store.delete("cart:guest");
    expect(await store.get("cart:guest")).toBeNull();
  });

  it("atomically merges duplicate lines and removes the guest cart", async () => {
    const store = new MemoryCartStore();
    await store.set("cart:user", {
      items: [{ productId: "product-1", variantId: "variant-1", quantity: 2 }],
      updatedAt: "2026-06-09T00:00:00.000Z",
    });
    await store.set("cart:guest", {
      items: [{ productId: "product-1", variantId: "variant-1", quantity: 3 }],
      updatedAt: "2026-06-09T00:00:00.000Z",
    });

    const merged = await store.merge("cart:guest", "cart:user", {
      "product-1:variant-1": 5,
    });

    expect(merged.items).toEqual([
      { productId: "product-1", variantId: "variant-1", quantity: 5 },
    ]);
    expect(await store.get("cart:guest")).toBeNull();
  });

  it("leaves both carts unchanged when a merge exceeds stock", async () => {
    const store = new MemoryCartStore();
    const userCart = {
      items: [{ productId: "product-1", quantity: 2 }],
      updatedAt: "2026-06-09T00:00:00.000Z",
    };
    const guestCart = {
      items: [{ productId: "product-1", quantity: 3 }],
      updatedAt: "2026-06-09T00:00:00.000Z",
    };
    await store.set("cart:user", userCart);
    await store.set("cart:guest", guestCart);

    await expect(
      store.merge("cart:guest", "cart:user", { "product-1:": 4 }),
    ).rejects.toMatchObject({ code: "CART_MERGE_STOCK_CONFLICT" });
    expect(await store.get("cart:user")).toEqual(userCart);
    expect(await store.get("cart:guest")).toEqual(guestCart);
  });
});
