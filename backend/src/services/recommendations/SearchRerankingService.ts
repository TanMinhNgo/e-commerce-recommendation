import { isSaleActive } from "../../utils/pricing.js";
import { FeatureService } from "./FeatureService.js";
import { ScoringService } from "./ScoringService.js";
import type {
  RecommendationCandidate,
  RecommendationIdentity,
} from "./recommendationTypes.js";

interface SearchProduct {
  _id: unknown;
  categories: unknown[];
  tags: string[];
  popularityScore: number;
  createdAt: Date;
  sale?: { startsAt: Date; endsAt: Date; price: number } | null;
  variants: Array<{
    isActive: boolean;
    sale?: { startsAt: Date; endsAt: Date; price: number } | null;
  }>;
}

export class SearchRerankingService {
  public constructor(
    private readonly featureService = new FeatureService(),
    private readonly scoringService = new ScoringService(),
  ) {}

  public async rerank<T extends SearchProduct>(
    products: T[],
    identity: RecommendationIdentity,
    query: string,
  ): Promise<T[]> {
    if (products.length < 2) {
      return products;
    }
    const feature = await this.featureService.materializeIdentity(identity);
    const byId = new Map(products.map((product) => [String(product._id), product]));
    const candidates: RecommendationCandidate[] = products.map((product, index) => {
      const categories = product.categories.map((category) => {
        if (
          typeof category === "object" &&
          category !== null &&
          "_id" in category
        ) {
          return String(category._id);
        }
        return String(category);
      });
      const matchedCategories = categories.filter((category) =>
        feature.categoryWeights.has(category),
      );
      const matchedTags = product.tags.filter((tag) =>
        feature.tagWeights.has(tag),
      );
      return {
        productId: String(product._id),
        sharedCategoryCount: matchedCategories.length,
        sharedTagCount: matchedTags.length,
        interactionScore:
          matchedCategories.reduce(
            (score, category) => score + (feature.categoryWeights.get(category) ?? 0),
            0,
          ) +
          matchedTags.reduce(
            (score, tag) => score + (feature.tagWeights.get(tag) ?? 0),
            0,
          ),
        popularityScore: product.popularityScore,
        ageDays: Math.max(
          0,
          (Date.now() - product.createdAt.getTime()) / 86_400_000,
        ),
        isOnSale:
          isSaleActive(product.sale) ||
          product.variants.some(
            (variant) => variant.isActive && isSaleActive(variant.sale),
          ),
        searchScore: 1 - index / Math.max(1, products.length),
        reasons: [
          "search_relevance",
          ...(matchedCategories.length > 0 ? ["category_affinity"] : []),
          ...(matchedTags.length > 0 ? ["tag_affinity"] : []),
        ],
      };
    });
    const result = await this.scoringService.rank(candidates, candidates.length, {
      identity,
      surface: "search",
      query,
    });
    return result.items.flatMap((item) => {
      const product = byId.get(item.productId);
      return product ? [product] : [];
    });
  }
}
