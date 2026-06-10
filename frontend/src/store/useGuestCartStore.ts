import { create } from "zustand";

interface GuestCartState {
  optimisticItemCount: number;
  setOptimisticItemCount: (count: number) => void;
}

export const useGuestCartStore = create<GuestCartState>((set) => ({
  optimisticItemCount: 0,
  setOptimisticItemCount: (optimisticItemCount) =>
    set({ optimisticItemCount: Math.max(0, optimisticItemCount) }),
}));
