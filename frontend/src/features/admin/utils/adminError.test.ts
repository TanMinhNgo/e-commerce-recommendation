import { describe, expect, it } from "vitest";
import { getAdminErrorMessage } from "@/features/admin/utils/adminError";
import { ApiError } from "@/lib/apiError";

describe("admin error mapping", () => {
  it("maps actionable backend admin error codes", () => {
    expect(
      getAdminErrorMessage(
        new ApiError(409, {
          code: "INSUFFICIENT_STOCK",
          message: "stock conflict",
        }),
      ),
    ).toContain("Tồn kho");

    expect(
      getAdminErrorMessage(
        new ApiError(409, {
          code: "PAYMENT_INTENT_MISSING",
          message: "missing payment intent",
        }),
      ),
    ).toContain("PaymentIntent");
  });
});
