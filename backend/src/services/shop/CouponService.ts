import { Coupon } from "../../models/shop/Coupon.js";
import type { ClientSession } from "mongoose";
import {
  couponInputSchema,
  type CouponInput,
  type CouponUpdate,
} from "../../types/schemas.js";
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

  /** Lists all vouchers for staff management. */
  public async listManaged(query: {
    page: number;
    limit: number;
    search?: string | undefined;
    status?: "all" | "active" | "inactive";
  }) {
    const filter = {
      ...(query.status === "active"
        ? { isActive: true }
        : query.status === "inactive"
          ? { isActive: false }
          : {}),
      ...(query.search
        ? {
            $or: [
              { code: { $regex: query.search, $options: "i" } },
              { name: { $regex: query.search, $options: "i" } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.couponModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean()
        .exec(),
      this.couponModel.countDocuments(filter).exec(),
    ]);
    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  /** Updates a managed voucher without allowing its stable code to change. */
  public async update(id: string, input: CouponUpdate) {
    const current = await this.couponModel.findById(id).lean().exec();
    if (!current) {
      throw new AppError(404, "VOUCHER_NOT_FOUND", "Voucher not found");
    }
    const validated = couponInputSchema.parse({
      ...current,
      ...input,
      code: current.code,
    });
    const { code: _code, ...update } = validated;
    const voucher = await this.couponModel
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec();
    if (!voucher) {
      throw new AppError(404, "VOUCHER_NOT_FOUND", "Voucher not found");
    }
    return voucher;
  }

  /** Deactivates a voucher while preserving redemption history. */
  public async deactivate(id: string) {
    const voucher = await this.couponModel
      .findByIdAndUpdate(id, { $set: { isActive: false } }, { new: true })
      .exec();
    if (!voucher) {
      throw new AppError(404, "VOUCHER_NOT_FOUND", "Voucher not found");
    }
    return voucher;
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
