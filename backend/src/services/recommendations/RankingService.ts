import type {
  RankedRecommendation,
  RecommendationCandidate,
} from "./recommendationTypes.js";

export class RankingService {
  public rank(
    candidates: RecommendationCandidate[],
    limit: number,
  ): RankedRecommendation[] {
    return candidates
      .map((candidate) => ({
        productId: candidate.productId,
        score: this.score(candidate),
        reasons: candidate.reasons,
      }))
      .sort((left, right) =>
        right.score - left.score || left.productId.localeCompare(right.productId),
      )
      .slice(0, limit);
  }

  private score(candidate: RecommendationCandidate): number {
    const content =
      candidate.sharedCategoryCount * 18 +
      candidate.sharedTagCount * 8;
    const behavior = candidate.interactionScore * 4;
    const popularity = Math.log1p(Math.max(0, candidate.popularityScore)) * 3;
    const recency = Math.max(0, 14 - candidate.ageDays) * 0.25;
    const saleBoost = candidate.isOnSale ? 2 : 0;
    const searchRelevance = (candidate.searchScore ?? 0) * 40;
    return Number(
      (content + behavior + popularity + recency + saleBoost + searchRelevance).toFixed(4),
    );
  }
}
