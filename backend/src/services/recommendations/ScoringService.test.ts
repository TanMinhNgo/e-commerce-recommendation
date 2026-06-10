import { describe, expect, it, vi } from "vitest";
import { RankingService } from "./RankingService.js";
import type { RecommendationResultService } from "./RecommendationResultService.js";
import { ScoringService } from "./ScoringService.js";

const candidates = [
  {
    productId: "product-1",
    sharedCategoryCount: 1,
    sharedTagCount: 0,
    interactionScore: 1,
    popularityScore: 1,
    ageDays: 1,
    isOnSale: false,
    reasons: ["category_affinity"],
  },
  {
    productId: "product-2",
    sharedCategoryCount: 0,
    sharedTagCount: 0,
    interactionScore: 0,
    popularityScore: 100,
    ageDays: 1,
    isOnSale: false,
    reasons: ["popular"],
  },
];

describe("ScoringService", () => {
  it("uses SageMaker scores when the endpoint responds", async () => {
    const send = vi.fn().mockResolvedValue({
      Body: Buffer.from(JSON.stringify({
        scores: [
          { productId: "product-2", score: 0.95 },
          { productId: "product-1", score: 0.25 },
        ],
      })),
    });
    const recordAsync = vi.fn();
    const service = new ScoringService(
      new RankingService(),
      { send },
      { recordAsync } as unknown as RecommendationResultService,
      { endpointName: "recommendations", modelVersion: "v2", timeoutMs: 1000 },
    );

    const result = await service.rank(candidates, 2, { surface: "feed" });

    expect(result.strategy).toBe("sagemaker");
    expect(result.items.map((item) => item.productId)).toEqual([
      "product-2",
      "product-1",
    ]);
    expect(recordAsync).toHaveBeenCalledOnce();
  });

  it("falls back to heuristic ranking when SageMaker fails", async () => {
    const send = vi.fn().mockRejectedValue(new Error("endpoint unavailable"));
    const service = new ScoringService(
      new RankingService(),
      { send },
      { recordAsync: vi.fn() } as unknown as RecommendationResultService,
      { endpointName: "recommendations", modelVersion: "v2", timeoutMs: 1000 },
    );

    const result = await service.rank(candidates, 2, { surface: "feed" });

    expect(result.strategy).toBe("fallback");
    expect(result.items).toHaveLength(2);
  });
});
