import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { ownReviewQueryOptions } from "@/features/reviews/queries/reviewQueries";
import { apiClient } from "@/lib/apiClient";

describe("ownReviewQueryOptions", () => {
  it("loads the authenticated user's review endpoint", async () => {
    const review = {
      _id: "review-1",
      productId: "product-1",
      rating: 5,
      body: "Excellent",
      verifiedPurchase: true,
      images: [],
      isMine: true,
      createdAt: "2026-06-12T00:00:00.000Z",
      updatedAt: "2026-06-12T00:00:00.000Z",
    };
    const request = vi.spyOn(apiClient, "request").mockResolvedValue({
      data: review,
      meta: null,
      error: null,
    });
    const queryClient = new QueryClient();

    await expect(
      queryClient.fetchQuery(ownReviewQueryOptions("product-1", true)),
    ).resolves.toEqual(review);
    expect(request).toHaveBeenCalledWith("products/product-1/reviews/me");
  });
});
