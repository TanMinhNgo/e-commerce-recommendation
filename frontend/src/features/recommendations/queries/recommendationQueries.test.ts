import { describe, expect, it, vi } from "vitest";
import {
  feedQueryOptions,
  trendingQueryOptions,
} from "@/features/recommendations/queries/recommendationQueries";
import { apiClient } from "@/lib/apiClient";

const product = {
  _id: "507f1f77bcf86cd799439011",
  name: "Fallback product",
  slug: "fallback-product",
  description: "Fallback",
  price: 1000,
  stock: 1,
  images: [],
  categories: [],
  tags: [],
  variants: [],
  isActive: true,
  createdAt: "2026-06-15T00:00:00.000Z",
  updatedAt: "2026-06-15T00:00:00.000Z",
};

describe("recommendation query policy", () => {
  it("keeps recommendations fresh for 60 seconds without focus refetch", () => {
    const feed = feedQueryOptions();
    const trending = trendingQueryOptions();

    expect(feed.staleTime).toBe(60_000);
    expect(feed.refetchOnWindowFocus).toBe(false);
    expect(trending.staleTime).toBe(60_000);
    expect(trending.refetchOnWindowFocus).toBe(false);
  });

  it("falls back from feed to trending without surfacing the feed outage", async () => {
    const request = vi.spyOn(apiClient, "request");
    request
      .mockRejectedValueOnce(new Error("feed unavailable"))
      .mockResolvedValueOnce({ data: [product], meta: null, error: null });

    const options = feedQueryOptions(8);
    const queryFn = options.queryFn;
    if (typeof queryFn !== "function") {
      throw new Error("Expected a query function");
    }

    await expect(
      queryFn({
        client: undefined as never,
        meta: undefined,
        queryKey: options.queryKey,
        signal: new AbortController().signal,
      }),
    ).resolves.toEqual([
      expect.objectContaining({ _id: product._id, effectivePrice: 1000 }),
    ]);
    expect(request).toHaveBeenNthCalledWith(
      2,
      "recommendations/trending",
      { searchParams: { limit: 8 } },
    );
  });
});
