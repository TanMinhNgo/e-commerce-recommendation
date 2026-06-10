import { describe, expect, it, vi } from "vitest";
import { Coupon } from "../../models/shop/Coupon.js";
import { CouponService } from "./CouponService.js";
import type { HydratedCartItem } from "./CartService.js";

const item = (
  productId: string,
  categoryIds: string[],
  lineTotal: number,
): HydratedCartItem => ({
  productId,
  categoryIds,
  name: "Product",
  slug: "product",
  image: null,
  unitPrice: lineTotal,
  originalUnitPrice: lineTotal,
  saleDiscount: 0,
  isOnSale: false,
  discountPercent: 0,
  stock: 10,
  quantity: 1,
  lineTotal,
});

describe("CouponService", () => {
  it("applies a product voucher only to eligible cart lines", async () => {
    const exec = vi.fn().mockResolvedValue({
      code: "SHOE20",
      scope: "products",
      productIds: ["product-1"],
      categoryIds: [],
      discountType: "percent",
      discountValue: 20,
      minOrderAmount: 0,
      maxDiscountAmount: null,
      maxUses: null,
      usedCount: 0,
      startsAt: new Date("2026-01-01"),
      expiresAt: new Date("2027-01-01"),
    });
    const couponModel = {
      findOne: vi.fn().mockReturnValue({ lean: vi.fn().mockReturnValue({ exec }) }),
    } as unknown as typeof Coupon;
    const service = new CouponService(couponModel);

    await expect(
      service.apply("SHOE20", [
        item("product-1", [], 10_000),
        item("product-2", [], 5_000),
      ]),
    ).resolves.toEqual({
      code: "SHOE20",
      eligibleSubtotal: 10_000,
      discount: 2_000,
    });
  });

  it("rejects a voucher with no eligible cart lines", async () => {
    const exec = vi.fn().mockResolvedValue({
      code: "CATEGORY10",
      scope: "categories",
      productIds: [],
      categoryIds: ["category-1"],
      discountType: "percent",
      discountValue: 10,
      minOrderAmount: 0,
      maxDiscountAmount: null,
      maxUses: null,
      usedCount: 0,
      startsAt: new Date("2026-01-01"),
      expiresAt: new Date("2027-01-01"),
    });
    const couponModel = {
      findOne: vi.fn().mockReturnValue({ lean: vi.fn().mockReturnValue({ exec }) }),
    } as unknown as typeof Coupon;
    const service = new CouponService(couponModel);

    await expect(
      service.apply("CATEGORY10", [item("product-1", ["category-2"], 10_000)]),
    ).rejects.toMatchObject({ code: "VOUCHER_NOT_APPLICABLE" });
  });
});
