import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { useCartMutations } from "@/features/cart/hooks/useCartMutations";
import type { Cart } from "@/features/cart/types";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import { useGuestCartStore } from "@/store/useGuestCartStore";

const cart: Cart = {
  key: "cart:guest",
  items: [
    {
      productId: "507f1f77bcf86cd799439011",
      categoryIds: [],
      name: "Product",
      slug: "product",
      image: null,
      unitPrice: 1000,
      originalUnitPrice: 1000,
      saleDiscount: 0,
      isOnSale: false,
      discountPercent: 0,
      stock: 5,
      quantity: 2,
      lineTotal: 2000,
    },
  ],
  subtotal: 2000,
  itemCount: 2,
  updatedAt: "2026-06-12T00:00:00.000Z",
};

describe("useCartMutations", () => {
  it("restores the previous cart and badge after an optimistic update fails", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
    });
    queryClient.setQueryData(queryKeys.cart, cart);
    useGuestCartStore.getState().setOptimisticItemCount(2);
    vi.spyOn(apiClient, "request").mockRejectedValue(new Error("network"));
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useCartMutations(), { wrapper });

    await act(async () => {
      await result.current.update
        .mutateAsync({
          productId: "507f1f77bcf86cd799439011",
          quantity: 4,
        })
        .catch(() => undefined);
    });

    await waitFor(() => {
      expect(queryClient.getQueryData<Cart>(queryKeys.cart)).toEqual(cart);
      expect(useGuestCartStore.getState().optimisticItemCount).toBe(2);
    });
  });
});
