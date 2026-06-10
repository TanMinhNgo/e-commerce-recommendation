import { Coupon } from "../../models/shop/Coupon.js";
import type { ClientSession } from "mongoose";
import type { CouponInput } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import type { HydratedCartItem } from "./CartService.js";

export interface AppliedCoupon {
  code: string;
  discount: number;
  eligibleSubtotal: number;
}

export class CouponService {
  public constructor(private readonly couponModel = Coupon) {}

  /** Validates a coupon against date, usage, and subtotal constraints. */
  public async apply(
    code: string | undefined,
    items: HydratedCartItem[],
  ): Promise<AppliedCoupon | null> {
    if (!code) {
      return null;
    }
    const coupon = await this.couponModel.findOne({ code: code.toUpperCase(), isActive: true }).lean().exec();
    const now = new Date();
    if (
      !coupon ||
      coupon.startsAt > now ||
      coupon.expiresAt <= now ||
      (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses)
    ) {
      throw new AppError(400, "COUPON_INVALID", "Coupon is invalid or expired");
    }
    const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
    const eligibleSubtotal = this.getEligibleSubtotal(coupon, items);
    if (eligibleSubtotal === 0) {
      throw new AppError(
        400,
        "VOUCHER_NOT_APPLICABLE",
        "Voucher does not apply to any item in the cart",
      );
    }
    const minOrderAmount = coupon.minOrderAmount ?? 0;
    if (subtotal < minOrderAmount) {
      throw new AppError(
        400,
        "COUPON_MINIMUM_NOT_MET",
        `Order subtotal must be at least ${minOrderAmount}`,
      );
    }

    const rawDiscount =
      coupon.discountType === "percent"
        ? Math.floor((eligibleSubtotal * coupon.discountValue) / 100)
        : coupon.discountValue;
    const cappedDiscount =
      coupon.maxDiscountAmount == null
        ? rawDiscount
        : Math.min(rawDiscount, coupon.maxDiscountAmount);
    return {
      code: coupon.code,
      discount: Math.min(cappedDiscount, eligibleSubtotal),
      eligibleSubtotal,
    };
  }

  /** Lists vouchers that are currently active and still have global redemptions available. */
  public async listActive() {
    const now = new Date();
    return this.couponModel
      .find({
        isActive: true,
        startsAt: { $lte: now },
        expiresAt: { $gt: now },
        $or: [{ maxUses: null }, { $expr: { $lt: ["$usedCount", "$maxUses"] } }],
      })
      .select("-usedCount")
      .sort({ expiresAt: 1 })
      .lean()
      .exec();
  }

  /** Creates an administratively managed coupon. */
  public async create(input: CouponInput) {
    const exists = await this.couponModel.exists({ code: input.code });
    if (exists) {
      throw new AppError(409, "COUPON_CODE_EXISTS", "Coupon code already exists");
    }
    return this.couponModel.create(input);
  }

  /** Atomically records one successful coupon redemption. */
  public async incrementUsage(code: string, session: ClientSession): Promise<void> {
    const coupon = await this.couponModel.findOneAndUpdate(
      { code, $or: [{ maxUses: null }, { $expr: { $lt: ["$usedCount", "$maxUses"] } }] },
      { $inc: { usedCount: 1 } },
      { session },
    );
    if (!coupon) {
      throw new AppError(409, "VOUCHER_REDEMPTION_EXHAUSTED", "Voucher has no redemptions left");
    }
  }

  /** Reverses a reservation-time coupon redemption after checkout cancellation. */
  public async decrementUsage(code: string): Promise<void> {
    await this.couponModel.updateOne(
      { code, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } },
    );
  }

  private getEligibleSubtotal(
    coupon: {
      scope: "order" | "products" | "categories";
      productIds: unknown[];
      categoryIds: unknown[];
    },
    items: HydratedCartItem[],
  ): number {
    const productIds = new Set(coupon.productIds.map(String));
    const categoryIds = new Set(coupon.categoryIds.map(String));
    return items
      .filter((item) => {
        if (coupon.scope === "order") {
          return true;
        }
        if (coupon.scope === "products") {
          return productIds.has(item.productId);
        }
        return item.categoryIds.some((categoryId) => categoryIds.has(categoryId));
      })
      .reduce((total, item) => total + item.lineTotal, 0);
  }
}
