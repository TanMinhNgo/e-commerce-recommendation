import { create } from "zustand";

interface UIState {
  cartDrawerOpen: boolean;
  mobileNavigationOpen: boolean;
  modal: string | null;
  setCartDrawerOpen: (open: boolean) => void;
  setMobileNavigationOpen: (open: boolean) => void;
  setModal: (modal: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  cartDrawerOpen: false,
  mobileNavigationOpen: false,
  modal: null,
  setCartDrawerOpen: (cartDrawerOpen) => set({ cartDrawerOpen }),
  setMobileNavigationOpen: (mobileNavigationOpen) =>
    set({ mobileNavigationOpen }),
  setModal: (modal) => set({ modal }),
}));
