import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import type { Product } from "@/features/products/types";
import { normalizeProductPricing } from "@/features/products/utils/productPricing";

const recommendationQuery = (
  key: readonly unknown[],
  path: string,
  limit: number,
) =>
  queryOptions({
    queryKey: [...key, limit],
    queryFn: async () => {
      const response = await apiClient.request<Product[]>(path, {
        searchParams: { limit },
      });
      return response.data.map(normalizeProductPricing);
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

export const trendingQueryOptions = (limit = 8) =>
  recommendationQuery(
    [...queryKeys.recommendations, "trending"],
    "recommendations/trending",
    limit,
  );

export const feedQueryOptions = (limit = 8) =>
  queryOptions({
    ...recommendationQuery(
      [...queryKeys.recommendations, "feed"],
      "recommendations/feed",
      limit,
    ),
    queryFn: async () => {
      try {
        const feed = await apiClient.request<Product[]>("recommendations/feed", {
          searchParams: { limit },
        });
        if (feed.data.length > 0) {
          return feed.data.map(normalizeProductPricing);
        }
      } catch {
        // A recommendation outage should not block product discovery.
      }
      try {
        const trending = await apiClient.request<Product[]>(
          "recommendations/trending",
          { searchParams: { limit } },
        );
        return trending.data.map(normalizeProductPricing);
      } catch {
        const catalog = await apiClient.request<Product[]>("products", {
          searchParams: { page: 1, limit, sort: "popular" },
        });
        return catalog.data.map(normalizeProductPricing);
      }
    },
  });

export const similarQueryOptions = (productId: string, limit = 4) =>
  queryOptions({
    ...recommendationQuery(
      [...queryKeys.recommendations, "similar", productId],
      `recommendations/similar/${productId}`,
      limit,
    ),
    queryFn: async () => {
      try {
        const response = await apiClient.request<Product[]>(
          `recommendations/similar/${productId}`,
          { searchParams: { limit } },
        );
        return response.data.map(normalizeProductPricing);
      } catch {
        const trending = await apiClient.request<Product[]>(
          "recommendations/trending",
          { searchParams: { limit } },
        );
        return trending.data.map(normalizeProductPricing);
      }
    },
  });
