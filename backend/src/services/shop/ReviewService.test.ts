import { describe, expect, it, vi } from "vitest";
import { Order } from "../../models/shop/Order.js";
import { Product } from "../../models/shop/Product.js";
import { Review } from "../../models/shop/Review.js";
import { ReviewService } from "./ReviewService.js";

const productId = "507f1f77bcf86cd799439011";
const userId = "user_123";

describe("ReviewService", () => {
  it("marks a review verified when the user purchased the product", async () => {
    const create = vi.fn().mockResolvedValue({ id: "review-1" });
    const reviewModel = {
      exists: vi.fn().mockResolvedValue(null),
      create,
    } as unknown as typeof Review;
    const productModel = {
      exists: vi.fn().mockResolvedValue({ _id: productId }),
    } as unknown as typeof Product;
    const orderExists = vi.fn().mockResolvedValue({ _id: "order-1" });
    const orderModel = { exists: orderExists } as unknown as typeof Order;
    const service = new ReviewService(reviewModel, productModel, orderModel);

    await service.create(productId, userId, { rating: 5, body: "Excellent" });

    expect(orderExists).toHaveBeenCalledWith({
      userId,
      "items.productId": productId,
      status: {
        $in: [
          "paid",
          "processing",
          "ready_for_pickup",
          "shipping",
          "delivered",
          "delivery_failed",
          "refund_requested",
          "refund_pending",
          "refunded",
        ],
      },
    });
    expect(create).toHaveBeenCalledWith({
      productId,
      userId,
      rating: 5,
      body: "Excellent",
      verifiedPurchase: true,
    });
  });

  it("creates an unverified review when no qualifying order exists", async () => {
    const create = vi.fn().mockResolvedValue({ id: "review-1" });
    const reviewModel = {
      exists: vi.fn().mockResolvedValue(null),
      create,
    } as unknown as typeof Review;
    const productModel = {
      exists: vi.fn().mockResolvedValue({ _id: productId }),
    } as unknown as typeof Product;
    const orderModel = {
      exists: vi.fn().mockResolvedValue(null),
    } as unknown as typeof Order;
    const service = new ReviewService(reviewModel, productModel, orderModel);

    await service.create(productId, userId, { rating: 3, body: "Good" });

    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      verifiedPurchase: false,
    }));
  });

  it("rejects a second review from the same user", async () => {
    const reviewModel = {
      exists: vi.fn().mockResolvedValue({ _id: "review-1" }),
    } as unknown as typeof Review;
    const productModel = {
      exists: vi.fn().mockResolvedValue({ _id: productId }),
    } as unknown as typeof Product;
    const service = new ReviewService(reviewModel, productModel, Order);

    await expect(
      service.create(productId, userId, { rating: 4, body: "Already reviewed" }),
    ).rejects.toMatchObject({ statusCode: 409, code: "REVIEW_EXISTS" });
  });

  it("updates only the review owned by the authenticated user", async () => {
    const exec = vi.fn().mockResolvedValue({ id: "review-1", rating: 4 });
    const findOneAndUpdate = vi.fn().mockReturnValue({ exec });
    const reviewModel = { findOneAndUpdate } as unknown as typeof Review;
    const service = new ReviewService(reviewModel, Product, Order);

    await service.update(productId, userId, { rating: 4 });

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { productId, userId },
      { $set: { rating: 4 } },
      { new: true, runValidators: true },
    );
  });
});
