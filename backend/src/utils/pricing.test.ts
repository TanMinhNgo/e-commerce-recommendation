import { describe, expect, it } from "vitest";
import { resolvePrice } from "./pricing.js";

describe("resolvePrice", () => {
  it("returns the sale price during the configured window", () => {
    expect(
      resolvePrice(
        10_000,
        {
          price: 8_000,
          startsAt: "2026-06-01T00:00:00.000Z",
          endsAt: "2026-06-30T00:00:00.000Z",
        },
        new Date("2026-06-09T00:00:00.000Z"),
      ),
    ).toEqual({
      originalPrice: 10_000,
      effectivePrice: 8_000,
      isOnSale: true,
      discountPercent: 20,
    });
  });

  it("returns regular pricing outside the sale window", () => {
    expect(
      resolvePrice(
        10_000,
        {
          price: 8_000,
          startsAt: "2026-07-01T00:00:00.000Z",
          endsAt: "2026-07-31T00:00:00.000Z",
        },
        new Date("2026-06-09T00:00:00.000Z"),
      ).effectivePrice,
    ).toBe(10_000);
  });
});
