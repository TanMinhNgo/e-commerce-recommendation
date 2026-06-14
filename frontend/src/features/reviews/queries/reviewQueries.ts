import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import type { Review, ReviewListMeta } from "@/features/reviews/types";

const REVIEW_PAGE_SIZE = 6;

export const reviewsInfiniteQueryOptions = (productId: string) =>
  infiniteQueryOptions({
    queryKey: [...queryKeys.reviews, productId],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await apiClient.request<Review[], ReviewListMeta>(
        `products/${productId}/reviews`,
        {
          searchParams: {
            page: pageParam,
            limit: REVIEW_PAGE_SIZE,
          },
        },
      );
      return { items: response.data, meta: response.meta };
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta && lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });

export const ownReviewQueryOptions = (productId: string, enabled: boolean) =>
  queryOptions({
    queryKey: [...queryKeys.reviews, productId, "mine"],
    queryFn: async () =>
      (
        await apiClient.request<Review | null>(
          `products/${productId}/reviews/me`,
        )
      ).data,
    enabled,
  });
