import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { BehaviorEvent } from "../../models/recommendations/BehaviorEvent.js";
import { Product } from "../../models/shop/Product.js";
import { AppError } from "../../utils/AppError.js";
import { isSaleActive } from "../../utils/pricing.js";
import type { RecommendationCache } from "./RecommendationCache.js";
import { FeatureService } from "./FeatureService.js";
import {
  getRecommendationOwner,
  type RecommendationCandidate,
  type RecommendationIdentity,
} from "./recommendationTypes.js";

const interactionWeights = {
  view: 1,
  click: 2,
  like: 5,
  purchase: 10,
  search: 1,
  addToCart: 4,
} as const;

type PreferenceMap = Map<string, number>;

export class CandidateService {
  public constructor(
    private readonly cache: RecommendationCache,
    private readonly productModel = Product,
    private readonly eventModel = BehaviorEvent,
    private readonly featureService = new FeatureService(),
  ) {}

  public async getPersonalized(
    identity: RecommendationIdentity,
    poolSize = 100,
  ): Promise<RecommendationCandidate[]> {
    const cacheKey = `recommendation:candidates:${getRecommendationOwner(identity)}`;
    const cached = await this.cache.get<RecommendationCandidate[]>(cacheKey);
    if (cached) {
      return cached.slice(0, poolSize);
    }

    const ownerFilter = identity.userId
      ? { userId: identity.userId }
      : { sessionId: identity.sessionId ?? "" };
    const events = await this.eventModel
      .find(ownerFilter)
      .sort({ timestamp: -1 })
      .limit(100)
      .select("productId type")
      .lean()
      .exec();
    const productScores = new Map<string, number>();
    for (const event of events) {
      if (!event.productId) {
        continue;
      }
      const productId = String(event.productId);
      productScores.set(
        productId,
        (productScores.get(productId) ?? 0) + interactionWeights[event.type],
      );
    }
    if (productScores.size === 0) {
      await this.featureService.materializeIdentity(identity);
      return this.getPopular(poolSize);
    }

    const seeds = await this.productModel
      .find({ _id: { $in: [...productScores.keys()] } })
      .select("categories tags")
      .lean()
      .exec();
    const categoryAffinity: PreferenceMap = new Map();
    const tagAffinity: PreferenceMap = new Map();
    for (const seed of seeds) {
      const weight = productScores.get(String(seed._id)) ?? 0;
      for (const category of seed.categories) {
        this.increment(categoryAffinity, String(category), weight);
      }
      for (const tag of seed.tags) {
        this.increment(tagAffinity, tag, weight);
      }
    }
    await this.featureService.materializeIdentity(identity);

    const candidates = await this.queryRelated(
      [...categoryAffinity.keys()],
      [...tagAffinity.keys()],
      [...productScores.keys()].slice(0, 30),
      Math.max(poolSize, 100),
    );
    const result = candidates.map((product) =>
      this.toCandidate(product, categoryAffinity, tagAffinity),
    );
    await this.cache.set(
      cacheKey,
      result,
      env.RECOMMENDATION_CANDIDATE_TTL_SECONDS,
    );
    return result.slice(0, poolSize);
  }

  public async getRelatedToProducts(
    productIds: string[],
    poolSize = 100,
  ): Promise<RecommendationCandidate[]> {
    const uniqueIds = [...new Set(productIds)];
    if (uniqueIds.length === 0) {
      return this.getPopular(poolSize);
    }
    if (uniqueIds.some((productId) => !Types.ObjectId.isValid(productId))) {
      throw new AppError(400, "INVALID_PRODUCT_ID", "Invalid product id");
    }
    const seeds = await this.productModel
      .find({ _id: { $in: uniqueIds }, isActive: true })
      .select("categories tags")
      .lean()
      .exec();
    if (seeds.length === 0) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Product not found");
    }
    const categoryAffinity: PreferenceMap = new Map();
    const tagAffinity: PreferenceMap = new Map();
    for (const seed of seeds) {
      for (const category of seed.categories) {
        this.increment(categoryAffinity, String(category), 1);
      }
      for (const tag of seed.tags) {
        this.increment(tagAffinity, tag, 1);
      }
    }
    const candidates = await this.queryRelated(
      [...categoryAffinity.keys()],
      [...tagAffinity.keys()],
      uniqueIds,
      poolSize,
    );
    return candidates.map((product) =>
      this.toCandidate(product, categoryAffinity, tagAffinity),
    );
  }

  public async getPopular(poolSize = 100): Promise<RecommendationCandidate[]> {
    const products = await this.productModel
      .find({ isActive: true })
      .select("_id popularityScore createdAt sale variants")
      .sort({ popularityScore: -1, createdAt: -1 })
      .limit(poolSize)
      .lean()
      .exec();
    return products.map((product) => ({
      productId: String(product._id),
      sharedCategoryCount: 0,
      sharedTagCount: 0,
      interactionScore: 0,
      popularityScore: product.popularityScore,
      ageDays: this.ageDays(product.createdAt),
      isOnSale: this.hasActiveSale(product),
      reasons: ["popular"],
    }));
  }

  private async queryRelated(
    categories: string[],
    tags: string[],
    excludedIds: string[],
    limit: number,
  ) {
    if (categories.length === 0 && tags.length === 0) {
      return [];
    }
    return this.productModel
      .find({
        isActive: true,
        _id: { $nin: excludedIds },
        $or: [
          ...(categories.length > 0 ? [{ categories: { $in: categories } }] : []),
          ...(tags.length > 0 ? [{ tags: { $in: tags } }] : []),
        ],
      })
      .select("_id categories tags popularityScore createdAt sale variants")
      .limit(limit)
      .lean()
      .exec();
  }

  private toCandidate(
    product: {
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
    },
    categoryAffinity: PreferenceMap,
    tagAffinity: PreferenceMap,
  ): RecommendationCandidate {
    const matchingCategories = product.categories
      .map(String)
      .filter((category) => categoryAffinity.has(category));
    const matchingTags = product.tags.filter((tag) => tagAffinity.has(tag));
    return {
      productId: String(product._id),
      sharedCategoryCount: matchingCategories.length,
      sharedTagCount: matchingTags.length,
      interactionScore:
        matchingCategories.reduce(
          (score, category) => score + (categoryAffinity.get(category) ?? 0),
          0,
        ) +
        matchingTags.reduce(
          (score, tag) => score + (tagAffinity.get(tag) ?? 0),
          0,
        ),
      popularityScore: product.popularityScore,
      ageDays: this.ageDays(product.createdAt),
      isOnSale: this.hasActiveSale(product),
      reasons: [
        ...(matchingCategories.length > 0 ? ["category_affinity"] : []),
        ...(matchingTags.length > 0 ? ["tag_affinity"] : []),
      ],
    };
  }

  private hasActiveSale(product: {
    sale?: { startsAt: Date; endsAt: Date; price: number } | null;
    variants: Array<{
      isActive: boolean;
      sale?: { startsAt: Date; endsAt: Date; price: number } | null;
    }>;
  }): boolean {
    return isSaleActive(product.sale) ||
      product.variants.some((variant) => variant.isActive && isSaleActive(variant.sale));
  }

  private ageDays(createdAt: Date): number {
    return Math.max(0, (Date.now() - createdAt.getTime()) / 86_400_000);
  }

  private increment(map: PreferenceMap, key: string, amount: number): void {
    map.set(key, (map.get(key) ?? 0) + amount);
  }
}
