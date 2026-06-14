import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import type { Cart } from "@/features/cart/types";

export const cartQueryOptions = queryOptions({
  queryKey: queryKeys.cart,
  queryFn: async () => (await apiClient.request<Cart>("cart")).data,
  staleTime: 15 * 1000,
});
