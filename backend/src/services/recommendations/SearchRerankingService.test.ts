import { describe, expect, it, vi } from "vitest";
import type { FeatureService } from "./FeatureService.js";
import type { ScoringService } from "./ScoringService.js";
import { SearchRerankingService } from "./SearchRerankingService.js";

describe("SearchRerankingService", () => {
  it("passes search relevance and owner affinity to the shared scorer", async () => {
    const materializeIdentity = vi.fn().mockResolvedValue({
      categoryWeights: new Map([["category-2", 5]]),
      tagWeights: new Map(),
      eventCounts: new Map(),
    });
    const rank = vi.fn().mockImplementation(async (candidates) => ({
      items: [...candidates]
        .sort((left, right) => right.interactionScore - left.interactionScore)
        .map((candidate) => ({
          productId: candidate.productId,
          score: candidate.interactionScore,
          reasons: candidate.reasons,
        })),
      strategy: "heuristic",
      modelVersion: "test",
    }));
    const service = new SearchRerankingService(
      { materializeIdentity } as unknown as FeatureService,
      { rank } as unknown as ScoringService,
    );
    const products = [
      {
        _id: "product-1",
        categories: ["category-1"],
        tags: [],
        popularityScore: 10,
        createdAt: new Date(),
        variants: [],
      },
      {
        _id: "product-2",
        categories: ["category-2"],
        tags: [],
        popularityScore: 1,
        createdAt: new Date(),
        variants: [],
      },
    ];

    const result = await service.rerank(products, { userId: "user-1" }, "shoe");

    expect(result.map((product) => product._id)).toEqual(["product-2", "product-1"]);
    expect(rank).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          productId: "product-2",
          interactionScore: 5,
        }),
      ]),
      2,
      { identity: { userId: "user-1" }, surface: "search", query: "shoe" },
    );
  });
});
