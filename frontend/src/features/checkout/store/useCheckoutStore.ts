import { create } from "zustand";
import type { ShippingAddress } from "@/features/checkout/types";

interface CheckoutDraft {
  currentStep: number;
  email: string;
  voucherCode: string;
  shippingAddress: ShippingAddress;
  idempotencyKey: string;
}

interface CheckoutState extends CheckoutDraft {
  reset: () => void;
  updateDraft: (draft: Partial<CheckoutDraft>) => void;
}

const newKey = (): string => `checkout-${crypto.randomUUID()}`;

const initialAddress: ShippingAddress = {
  fullName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "US",
};

const initialDraft = (): CheckoutDraft => ({
  currentStep: 0,
  email: "",
  voucherCode: "",
  shippingAddress: initialAddress,
  idempotencyKey: newKey(),
});

export const useCheckoutStore = create<CheckoutState>((set) => ({
  ...initialDraft(),
  reset: () => set(initialDraft()),
  updateDraft: (draft) => set(draft),
}));
