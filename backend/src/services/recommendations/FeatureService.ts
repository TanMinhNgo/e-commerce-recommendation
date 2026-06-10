import { env } from "../../config/env.js";
import { BehaviorEvent } from "../../models/recommendations/BehaviorEvent.js";
import { ProductFeature } from "../../models/recommendations/ProductFeature.js";
import { UserFeature } from "../../models/recommendations/UserFeature.js";
import { Product } from "../../models/shop/Product.js";
import { isSaleActive } from "../../utils/pricing.js";
import type { RecommendationIdentity } from "./recommendationTypes.js";

const eventWeights: Record<string, number> = {
  view: 1,
  click: 2,
  like: 5,
  purchase: 10,
  search: 1,
  addToCart: 4,
};

export interface OwnerFeature {
  categoryWeights: Map<string, number>;
  tagWeights: Map<string, number>;
  eventCounts: Map<string, number>;
  lastEventAt?: Date;
}

export class FeatureService {
  public constructor(
    private readonly userFeatureModel = UserFeature,
    private readonly productFeatureModel = ProductFeature,
    private readonly eventModel = BehaviorEvent,
    private readonly productModel = Product,
  ) {}

  public async materializeIdentity(
    identity: RecommendationIdentity,
  ): Promise<OwnerFeature> {
    const ownerFilter = identity.userId
      ? { userId: identity.userId }
      : { sessionId: identity.sessionId ?? "" };
    const events = await this.eventModel
      .find(ownerFilter)
      .sort({ timestamp: -1 })
      .limit(200)
      .select("productId type timestamp")
      .lean()
      .exec();
    const productWeights = new Map<string, number>();
    const eventCounts = new Map<string, number>();
    for (const event of events) {
      eventCounts.set(event.type, (eventCounts.get(event.type) ?? 0) + 1);
      if (event.productId) {
        const productId = String(event.productId);
        productWeights.set(
          productId,
          (productWeights.get(productId) ?? 0) + (eventWeights[event.type] ?? 0),
        );
      }
    }
    const products = productWeights.size === 0
      ? []
      : await this.productModel
          .find({ _id: { $in: [...productWeights.keys()] } })
          .select("categories tags")
          .lean()
          .exec();
    const categoryWeights = new Map<string, number>();
    const tagWeights = new Map<string, number>();
    for (const product of products) {
      const weight = productWeights.get(String(product._id)) ?? 0;
      for (const category of product.categories) {
        this.increment(categoryWeights, String(category), weight);
      }
      for (const tag of product.tags) {
        this.increment(tagWeights, tag, weight);
      }
    }
    const ownerType = identity.userId ? "user" : "session";
    const ownerId = identity.userId ?? identity.sessionId ?? "";
    const lastEventAt = events[0]?.timestamp;
    await this.userFeatureModel.updateOne(
      { ownerType, ownerId },
      {
        $set: {
          categoryWeights: Object.fromEntries(categoryWeights),
          tagWeights: Object.fromEntries(tagWeights),
          eventCounts: Object.fromEntries(eventCounts),
          lastEventAt: lastEventAt ?? null,
          modelVersion: env.SAGEMAKER_MODEL_VERSION,
          generatedAt: new Date(),
        },
      },
      { upsert: true },
    ).exec();
    return {
      categoryWeights,
      tagWeights,
      eventCounts,
      ...(lastEventAt ? { lastEventAt } : {}),
    };
  }

  public async materializeProducts(): Promise<number> {
    const products = await this.productModel
      .find({})
      .select("_id categories tags popularityScore price stock sale variants")
      .lean()
      .exec();
    if (products.length === 0) {
      return 0;
    }
    const generatedAt = new Date();
    await this.productFeatureModel.bulkWrite(
      products.map((product) => ({
        updateOne: {
          filter: { productId: product._id },
          update: {
            $set: {
              categoryIds: product.categories.map(String),
              tags: product.tags,
              popularityScore: product.popularityScore,
              price: product.price,
              stock: product.stock,
              isOnSale:
                isSaleActive(product.sale) ||
                product.variants.some(
                  (variant) => variant.isActive && isSaleActive(variant.sale),
                ),
              modelVersion: env.SAGEMAKER_MODEL_VERSION,
              generatedAt,
            },
          },
          upsert: true,
        },
      })),
    );
    return products.length;
  }

  public async refreshAll(): Promise<{ users: number; products: number }> {
    const owners = await this.eventModel.aggregate<{
      _id: { ownerType: "user" | "session"; ownerId: string };
    }>([
      {
        $project: {
          ownerType: { $cond: [{ $ifNull: ["$userId", false] }, "user", "session"] },
          ownerId: { $ifNull: ["$userId", "$sessionId"] },
        },
      },
      { $match: { ownerId: { $type: "string", $ne: "" } } },
      { $group: { _id: { ownerType: "$ownerType", ownerId: "$ownerId" } } },
    ]).exec();
    for (const owner of owners) {
      await this.materializeIdentity(
        owner._id.ownerType === "user"
          ? { userId: owner._id.ownerId }
          : { sessionId: owner._id.ownerId },
      );
    }
    return {
      users: owners.length,
      products: await this.materializeProducts(),
    };
  }

  private increment(map: Map<string, number>, key: string, value: number): void {
    map.set(key, (map.get(key) ?? 0) + value);
  }
}
