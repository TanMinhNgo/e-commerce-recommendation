import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import type { Product } from "@/features/products/types";
import { normalizeProductPricing } from "@/features/products/utils/productPricing";

export const cartUpsellQueryOptions = (limit = 4) =>
  queryOptions({
    queryKey: [...queryKeys.recommendations, "cart-upsell", limit],
    queryFn: async () =>
      (
        await apiClient.request<Product[]>("recommendations/cart-upsell", {
          searchParams: { limit },
        })
      ).data.map(normalizeProductPricing),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
