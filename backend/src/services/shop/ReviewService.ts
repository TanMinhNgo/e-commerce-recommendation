import { Order } from "../../models/shop/Order.js";
import { Product } from "../../models/shop/Product.js";
import { Review } from "../../models/shop/Review.js";
import type { ReviewInput, ReviewUpdate } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";

interface ReviewListQuery {
  page: number;
  limit: number;
}

const verifiedPurchaseStatuses = [
  "paid",
  "processing",
  "ready_for_pickup",
  "shipping",
  "delivered",
  "delivery_failed",
  "refund_requested",
  "refund_pending",
  "refunded",
] as const;

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;

export class ReviewService {
  public constructor(
    private readonly reviewModel = Review,
    private readonly productModel = Product,
    private readonly orderModel = Order,
  ) {}

  /** Lists reviews for an existing product using newest-first pagination. */
  public async list(
    productId: string,
    query: ReviewListQuery,
    requesterId?: string,
  ) {
    await this.requireProduct(productId);
    const filter = { productId };
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.reviewModel
        .find(filter)
        .select("+userId")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean()
        .exec(),
      this.reviewModel.countDocuments(filter).exec(),
    ]);

    return {
      items: items.map(({ userId, ...review }) => ({
        ...review,
        isMine: requesterId !== undefined && userId === requesterId,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  /** Returns the authenticated user's review for a product, if one exists. */
  public async getMine(productId: string, userId: string) {
    await this.requireProduct(productId);
    const review = await this.reviewModel
      .findOne({ productId, userId })
      .lean()
      .exec();
    return review ? { ...review, isMine: true } : null;
  }

  /** Creates one review per authenticated user and derives purchase verification from orders. */
  public async create(productId: string, userId: string, input: ReviewInput) {
    await this.requireProduct(productId);
    const existing = await this.reviewModel.exists({ productId, userId });
    if (existing) {
      throw new AppError(409, "REVIEW_EXISTS", "You have already reviewed this product");
    }

    const verifiedPurchase = Boolean(
      await this.orderModel.exists({
        userId,
        "items.productId": productId,
        status: { $in: verifiedPurchaseStatuses },
      }),
    );

    try {
      return await this.reviewModel.create({
        productId,
        userId,
        ...input,
        verifiedPurchase,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new AppError(409, "REVIEW_EXISTS", "You have already reviewed this product");
      }
      throw error;
    }
  }

  /** Updates the authenticated user's review without accepting verification from the client. */
  public async update(productId: string, userId: string, input: ReviewUpdate) {
    const review = await this.reviewModel
      .findOneAndUpdate(
        { productId, userId },
        { $set: input },
        { new: true, runValidators: true },
      )
      .exec();
    if (!review) {
      throw new AppError(404, "REVIEW_NOT_FOUND", "Review not found");
    }
    return review;
  }

  /** Deletes the authenticated user's review. */
  public async remove(productId: string, userId: string) {
    const review = await this.reviewModel.findOneAndDelete({ productId, userId }).exec();
    if (!review) {
      throw new AppError(404, "REVIEW_NOT_FOUND", "Review not found");
    }
    return review;
  }

  private async requireProduct(productId: string): Promise<void> {
    const product = await this.productModel.exists({ _id: productId });
    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }
  }
}
