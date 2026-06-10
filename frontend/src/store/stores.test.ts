import { beforeEach, describe, expect, it } from "vitest";
import { useCheckoutStore } from "@/features/checkout/store/useCheckoutStore";
import { useGuestCartStore } from "@/store/useGuestCartStore";
import { useUIStore } from "@/store/useUIStore";

describe("UI stores", () => {
  beforeEach(() => {
    useUIStore.setState({
      cartDrawerOpen: false,
      mobileNavigationOpen: false,
      modal: null,
    });
    useGuestCartStore.setState({ optimisticItemCount: 0 });
    useCheckoutStore.getState().reset();
  });

  it("keeps navigation and modal state outside server state", () => {
    useUIStore.getState().setMobileNavigationOpen(true);
    useUIStore.getState().setModal("confirm-clear-cart");

    expect(useUIStore.getState()).toMatchObject({
      mobileNavigationOpen: true,
      modal: "confirm-clear-cart",
    });
  });

  it("prevents a negative optimistic cart badge", () => {
    useGuestCartStore.getState().setOptimisticItemCount(-2);

    expect(useGuestCartStore.getState().optimisticItemCount).toBe(0);
  });

  it("updates and resets the checkout draft", () => {
    useCheckoutStore.getState().updateDraft({
      currentStep: 2,
      email: "shopper@example.com",
    });

    expect(useCheckoutStore.getState()).toMatchObject({
      currentStep: 2,
      email: "shopper@example.com",
    });

    useCheckoutStore.getState().reset();
    expect(useCheckoutStore.getState()).toMatchObject({
      currentStep: 0,
      email: "",
      voucherCode: "",
    });
  });
});
