import { describe, expect, it, vi } from "vitest";
import type { Product } from "@/features/products/types";
import { normalizeProductPricing } from "@/features/products/utils/productPricing";

const product = (overrides: Partial<Product> = {}): Product => ({
  _id: "507f1f77bcf86cd799439011",
  name: "Test product",
  slug: "test-product",
  description: "Description",
  price: 100_000,
  sale: null,
  stock: 5,
  variants: [],
  images: [],
  categories: [],
  tags: [],
  popularityScore: 0,
  ...overrides,
});

describe("normalizeProductPricing", () => {
  it("resolves an active scheduled sale from backend sale fields", () => {
    vi.setSystemTime(new Date("2026-06-12T00:00:00.000Z"));

    const result = normalizeProductPricing(
      product({
        sale: {
          price: 75_000,
          startsAt: "2026-06-01T00:00:00.000Z",
          endsAt: "2026-06-30T00:00:00.000Z",
        },
      }),
    );

    expect(result.effectivePrice).toBe(75_000);
    expect(result.originalPrice).toBe(100_000);
    expect(result.discountPercent).toBe(25);
    expect(result.isOnSale).toBe(true);
    vi.useRealTimers();
  });

  it("uses the lowest active variant price and ignores inactive stock", () => {
    const result = normalizeProductPricing(
      product({
        price: 120_000,
        variants: [
          {
            _id: "507f1f77bcf86cd799439012",
            sku: "ACTIVE",
            name: "Active",
            attributes: {},
            price: 90_000,
            sale: null,
            stock: 2,
            isActive: true,
          },
          {
            _id: "507f1f77bcf86cd799439013",
            sku: "INACTIVE",
            name: "Inactive",
            attributes: {},
            price: 20_000,
            sale: null,
            stock: 8,
            isActive: false,
          },
        ],
      }),
    );

    expect(result.effectivePrice).toBe(90_000);
  });
});
