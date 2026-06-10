import { describe, expect, it } from "vitest";
import { RankingService } from "./RankingService.js";

describe("RankingService", () => {
  it("prioritizes behavioral and content affinity over raw popularity", () => {
    const service = new RankingService();
    const ranked = service.rank([
      {
        productId: "popular",
        sharedCategoryCount: 0,
        sharedTagCount: 0,
        interactionScore: 0,
        popularityScore: 10_000,
        ageDays: 30,
        isOnSale: false,
        reasons: ["popular"],
      },
      {
        productId: "relevant",
        sharedCategoryCount: 2,
        sharedTagCount: 1,
        interactionScore: 8,
        popularityScore: 10,
        ageDays: 2,
        isOnSale: true,
        reasons: ["category_affinity", "tag_affinity"],
      },
    ], 2);

    expect(ranked.map((item) => item.productId)).toEqual(["relevant", "popular"]);
    expect(ranked[0]?.score).toBeGreaterThan(ranked[1]?.score ?? 0);
  });
});
