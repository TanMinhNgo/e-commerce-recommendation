import { create } from "zustand";

interface CheckoutDraft {
  currentStep: number;
  email: string;
  voucherCode: string;
}

interface CheckoutState extends CheckoutDraft {
  reset: () => void;
  updateDraft: (draft: Partial<CheckoutDraft>) => void;
}

const initialDraft: CheckoutDraft = {
  currentStep: 0,
  email: "",
  voucherCode: "",
};

export const useCheckoutStore = create<CheckoutState>((set) => ({
  ...initialDraft,
  reset: () => set(initialDraft),
  updateDraft: (draft) => set(draft),
}));
