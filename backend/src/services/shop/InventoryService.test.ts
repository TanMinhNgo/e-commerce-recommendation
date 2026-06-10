import { describe, expect, it, vi } from "vitest";
import { Product } from "../../models/shop/Product.js";
import { InventoryService } from "./InventoryService.js";

describe("InventoryService", () => {
  it("reserves variant stock and synchronized product stock", async () => {
    const updateOne = vi.fn().mockResolvedValue({ modifiedCount: 1 });
    const service = new InventoryService({ updateOne } as unknown as typeof Product);

    const reserved = await service.reserve(
      { productId: "product-1", variantId: "variant-1", quantity: 2 },
      {} as never,
    );

    expect(reserved).toBe(true);
    expect(updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: "product-1",
        variants: { $elemMatch: expect.objectContaining({ _id: "variant-1" }) },
      }),
      {
        $inc: {
          "variants.$[variant].stock": -2,
          stock: -2,
        },
      },
      expect.objectContaining({
        arrayFilters: [{ "variant._id": "variant-1" }],
      }),
    );
  });

  it("releases variant stock and synchronized product stock", async () => {
    const updateOne = vi.fn().mockResolvedValue({ modifiedCount: 1 });
    const service = new InventoryService({ updateOne } as unknown as typeof Product);

    await service.release(
      { productId: "product-1", variantId: "variant-1", quantity: 3 },
      {} as never,
    );

    expect(updateOne).toHaveBeenCalledWith(
      { _id: "product-1", "variants._id": "variant-1" },
      {
        $inc: {
          "variants.$[variant].stock": 3,
          stock: 3,
        },
      },
      expect.objectContaining({
        arrayFilters: [{ "variant._id": "variant-1" }],
      }),
    );
  });
});
