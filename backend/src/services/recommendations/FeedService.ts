import { env } from "../../config/env.js";
import { Product } from "../../models/shop/Product.js";
import type { CartService } from "../shop/CartService.js";
import type { RecommendationCache } from "./RecommendationCache.js";
import { CandidateService } from "./CandidateService.js";
import { ScoringService } from "./ScoringService.js";
import {
  getRecommendationOwner,
  type RankedRecommendation,
  type RecommendationIdentity,
} from "./recommendationTypes.js";

export class FeedService {
  public constructor(
    private readonly candidateService: CandidateService,
    private readonly scoringService: ScoringService,
    private readonly cache: RecommendationCache,
    private readonly cartService: CartService,
    private readonly productModel = Product,
  ) {}

  /** Builds a ranked feed for a Clerk user or signed guest, with trending fallback. */
  public async getFeed(identity: RecommendationIdentity | undefined, limit: number) {
    if (!identity) {
      return this.getTrending(limit);
    }
    const cacheKey = `recommendation:feed:${getRecommendationOwner(identity)}:${limit}`;
    const cached = await this.cache.get<Awaited<ReturnType<FeedService["hydrate"]>>>(cacheKey);
    if (cached) {
      return cached;
    }
    let candidates = await this.candidateService.getPersonalized(identity, Math.max(100, limit * 5));
    if (candidates.length < limit) {
      const existing = new Set(candidates.map((candidate) => candidate.productId));
      const popular = await this.candidateService.getPopular(limit * 3);
      candidates = [
        ...candidates,
        ...popular.filter((candidate) => !existing.has(candidate.productId)),
      ];
    }
    const ranked = await this.scoringService.rank(candidates, limit, {
      identity,
      surface: "feed",
    });
    const products = await this.hydrate(ranked.items);
    await this.cache.set(cacheKey, products, env.RECOMMENDATION_FEED_TTL_SECONDS);
    return products;
  }

  /** Returns globally ranked products for cold-start users and cache misses. */
  public async getTrending(limit: number) {
    const cacheKey = `recommendation:trending:${limit}`;
    const cached = await this.cache.get<Awaited<ReturnType<FeedService["hydrate"]>>>(cacheKey);
    if (cached) {
      return cached;
    }
    const candidates = await this.candidateService.getPopular(Math.max(100, limit * 3));
    const ranked = await this.scoringService.rank(candidates, limit, {
      surface: "trending",
    });
    const products = await this.hydrate(ranked.items);
    await this.cache.set(cacheKey, products, env.RECOMMENDATION_FEED_TTL_SECONDS);
    return products;
  }

  /** Finds ranked content-similar products using the shared candidate pipeline. */
  public async getSimilar(productId: string, limit: number) {
    const cacheKey = `recommendation:similar:${productId}:${limit}`;
    const cached = await this.cache.get<Awaited<ReturnType<FeedService["hydrate"]>>>(cacheKey);
    if (cached) {
      return cached;
    }
    const candidates = await this.candidateService.getRelatedToProducts(
      [productId],
      Math.max(100, limit * 5),
    );
    const ranked = await this.scoringService.rank(candidates, limit, {
      surface: "similar",
      sourceProductIds: [productId],
    });
    const products = await this.hydrate(ranked.items);
    await this.cache.set(cacheKey, products, env.RECOMMENDATION_FEED_TTL_SECONDS);
    return products;
  }

  /** Recommends related products while excluding all products already in the cart. */
  public async getCartUpsell(identity: RecommendationIdentity, limit: number) {
    const cart = await this.cartService.get(identity);
    if (cart.items.length === 0) {
      return [];
    }
    const productIds = [...new Set(cart.items.map((item) => item.productId))];
    const cacheKey = `recommendation:upsell:${getRecommendationOwner(identity)}:${cart.updatedAt}:${limit}`;
    const cached = await this.cache.get<Awaited<ReturnType<FeedService["hydrate"]>>>(cacheKey);
    if (cached) {
      return cached;
    }
    const candidates = await this.candidateService.getRelatedToProducts(
      productIds,
      Math.max(100, limit * 5),
    );
    const excluded = new Set(productIds);
    const ranking = await this.scoringService.rank(candidates, limit * 2, {
      identity,
      surface: "cart_upsell",
      sourceProductIds: productIds,
    });
    const ranked = ranking.items
      .filter((candidate) => !excluded.has(candidate.productId))
      .slice(0, limit);
    const products = await this.hydrate(ranked);
    await this.cache.set(cacheKey, products, env.RECOMMENDATION_FEED_TTL_SECONDS);
    return products;
  }

  private async hydrate(ranked: RankedRecommendation[]) {
    if (ranked.length === 0) {
      return [];
    }
    const products = await this.productModel
      .find({ _id: { $in: ranked.map((item) => item.productId) }, isActive: true })
      .lean()
      .exec();
    const byId = new Map(products.map((product) => [String(product._id), product]));
    return ranked.flatMap((item) => {
      const product = byId.get(item.productId);
      return product
        ? [{
            ...product,
            recommendation: {
              score: item.score,
              reasons: item.reasons,
            },
          }]
        : [];
    });
  }
}
