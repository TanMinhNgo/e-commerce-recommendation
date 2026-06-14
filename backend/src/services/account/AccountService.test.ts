import { describe, expect, it, vi } from "vitest";
import { Category } from "../../models/shop/Category.js";
import { Product } from "../../models/shop/Product.js";
import { User } from "../../models/user/User.js";
import { AccountService } from "./AccountService.js";

describe("AccountService", () => {
  it("rejects preferences containing unknown categories", async () => {
    const categoryModel = {
      countDocuments: vi.fn().mockResolvedValue(1),
    } as unknown as typeof Category;
    const service = new AccountService(User, Product, categoryModel);

    await expect(
      service.updatePreferences("user_123", {
        categories: [
          "507f1f77bcf86cd799439011",
          "507f1f77bcf86cd799439012",
        ],
        tags: ["running"],
      }),
    ).rejects.toMatchObject({ code: "INVALID_PREFERENCE_CATEGORY" });
  });

  it("updates validated preferences on the synchronized user", async () => {
    const exec = vi.fn().mockResolvedValue({
      preferences: { categories: ["507f1f77bcf86cd799439011"], tags: ["running"] },
    });
    const query = { lean: vi.fn(), exec };
    query.lean.mockReturnValue(query);
    const userModel = {
      findOneAndUpdate: vi.fn().mockReturnValue(query),
    } as unknown as typeof User;
    const categoryModel = {
      countDocuments: vi.fn().mockResolvedValue(1),
    } as unknown as typeof Category;
    const service = new AccountService(userModel, Product, categoryModel);

    await expect(
      service.updatePreferences("user_123", {
        categories: ["507f1f77bcf86cd799439011"],
        tags: ["running"],
      }),
    ).resolves.toEqual({
      categories: ["507f1f77bcf86cd799439011"],
      tags: ["running"],
    });
  });

  it("rejects inactive or missing wishlist products", async () => {
    const productQuery = {
      lean: vi.fn(),
      exec: vi.fn().mockResolvedValue(null),
    };
    productQuery.lean.mockReturnValue(productQuery);
    const productModel = {
      findOne: vi.fn().mockReturnValue(productQuery),
    } as unknown as typeof Product;
    const service = new AccountService(User, productModel, Category);

    await expect(
      service.addWishlistItem("user_123", "507f1f77bcf86cd799439011"),
    ).rejects.toMatchObject({ code: "PRODUCT_NOT_FOUND" });
  });

  it("adds wishlist items idempotently with addToSet", async () => {
    const product = { _id: "507f1f77bcf86cd799439011", name: "Runner" };
    const productQuery = { lean: vi.fn(), exec: vi.fn().mockResolvedValue(product) };
    productQuery.lean.mockReturnValue(productQuery);
    const productModel = {
      findOne: vi.fn().mockReturnValue(productQuery),
    } as unknown as typeof Product;
    const findOneAndUpdate = vi.fn().mockResolvedValue({ clerkId: "user_123" });
    const userModel = { findOneAndUpdate } as unknown as typeof User;
    const service = new AccountService(userModel, productModel, Category);

    await expect(
      service.addWishlistItem("user_123", "507f1f77bcf86cd799439011"),
    ).resolves.toEqual(product);
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { clerkId: "user_123", deletedAt: null },
      { $addToSet: { savedProductIds: "507f1f77bcf86cd799439011" } },
      { new: true, runValidators: true },
    );
  });
});
