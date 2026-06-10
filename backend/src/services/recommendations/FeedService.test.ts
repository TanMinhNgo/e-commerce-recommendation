import { describe, expect, it, vi } from "vitest";
import { Product } from "../../models/shop/Product.js";
import type { CartService } from "../shop/CartService.js";
import type { CandidateService } from "./CandidateService.js";
import { FeedService } from "./FeedService.js";
import { MemoryRecommendationCache } from "./RecommendationCache.js";
import type { ScoringService } from "./ScoringService.js";

describe("FeedService", () => {
  it("hydrates products in ranking order and caches the feed", async () => {
    const getPersonalized = vi.fn().mockResolvedValue([
      {
        productId: "product-2",
        sharedCategoryCount: 2,
        sharedTagCount: 0,
        interactionScore: 10,
        popularityScore: 1,
        ageDays: 1,
        isOnSale: false,
        reasons: ["category_affinity"],
      },
      {
        productId: "product-1",
        sharedCategoryCount: 0,
        sharedTagCount: 0,
        interactionScore: 0,
        popularityScore: 100,
        ageDays: 20,
        isOnSale: false,
        reasons: ["popular"],
      },
    ]);
    const candidateService = {
      getPersonalized,
      getPopular: vi.fn().mockResolvedValue([]),
    } as unknown as CandidateService;
    const exec = vi.fn().mockResolvedValue([
      { _id: "product-1", name: "One" },
      { _id: "product-2", name: "Two" },
    ]);
    const productModel = {
      find: vi.fn().mockReturnValue({ lean: vi.fn().mockReturnValue({ exec }) }),
    } as unknown as typeof Product;
    const rank = vi.fn().mockImplementation(
      async (candidates: Array<{ productId: string; reasons: string[] }>, limit: number) => ({
        items: candidates.slice(0, limit).map((candidate, index) => ({
          productId: candidate.productId,
          score: 100 - index,
          reasons: candidate.reasons,
        })),
        strategy: "heuristic",
        modelVersion: "test",
      }),
    );
    const service = new FeedService(
      candidateService,
      { rank } as unknown as ScoringService,
      new MemoryRecommendationCache(),
      {} as CartService,
      productModel,
    );

    const first = await service.getFeed({ userId: "user-1" }, 2);
    const second = await service.getFeed({ userId: "user-1" }, 2);

    expect(first.map((product) => String(product._id))).toEqual(["product-2", "product-1"]);
    expect(first[0]?.recommendation.reasons).toContain("category_affinity");
    expect(second).toEqual(first);
    expect(getPersonalized).toHaveBeenCalledTimes(1);
    expect(rank).toHaveBeenCalledTimes(1);
  });
});
