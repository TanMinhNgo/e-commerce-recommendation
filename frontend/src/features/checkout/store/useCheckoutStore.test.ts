import { beforeEach, describe, expect, it } from "vitest";
import { useCheckoutStore } from "@/features/checkout/store/useCheckoutStore";

describe("useCheckoutStore", () => {
  beforeEach(() => {
    useCheckoutStore.getState().reset();
  });

  it("reuses one idempotency key while the checkout attempt is updated", () => {
    const firstKey = useCheckoutStore.getState().idempotencyKey;

    useCheckoutStore.getState().updateDraft({
      email: "buyer@example.com",
      currentStep: 2,
    });

    expect(useCheckoutStore.getState().idempotencyKey).toBe(firstKey);
  });

  it("creates a new idempotency key only when the attempt is reset", () => {
    const firstKey = useCheckoutStore.getState().idempotencyKey;

    useCheckoutStore.getState().reset();

    expect(useCheckoutStore.getState().idempotencyKey).not.toBe(firstKey);
  });
});
