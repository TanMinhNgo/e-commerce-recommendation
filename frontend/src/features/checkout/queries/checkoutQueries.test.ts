import { describe, expect, it, vi } from "vitest";
import { createCheckout } from "@/features/checkout/queries/checkoutQueries";
import { apiClient } from "@/lib/apiClient";

describe("createCheckout", () => {
  it("sends the stable idempotency key and no authoritative totals", async () => {
    const request = vi.spyOn(apiClient, "request").mockResolvedValue({
      data: { orderId: "order-1", checkoutUrl: "https://checkout.stripe.com/test" },
      meta: null,
      error: null,
    });

    await createCheckout({
      email: "buyer@example.com",
      voucherCode: "SAVE10",
      idempotencyKey: "checkout-1234567890123456",
      shippingAddress: {
        fullName: "Buyer",
        line1: "1 Main Street",
        city: "Austin",
        state: "Texas",
        postalCode: "78701",
        country: "us",
      },
    });

    expect(request).toHaveBeenCalledWith("checkout", {
      method: "POST",
      headers: { "Idempotency-Key": "checkout-1234567890123456" },
      json: {
        email: "buyer@example.com",
        voucherCode: "SAVE10",
        shippingAddress: {
          fullName: "Buyer",
          line1: "1 Main Street",
          line2: undefined,
          city: "Austin",
          state: "Texas",
          postalCode: "78701",
          country: "US",
        },
      },
    });
  });
});
