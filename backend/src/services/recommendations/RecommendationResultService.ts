import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";
import { RecommendationResult } from "../../models/recommendations/RecommendationResult.js";
import type {
  RecommendationRankingContext,
  RecommendationRankingResult,
} from "./recommendationTypes.js";

export class RecommendationResultService {
  public constructor(private readonly resultModel = RecommendationResult) {}

  public recordAsync(
    context: RecommendationRankingContext,
    result: RecommendationRankingResult,
  ): void {
    const identity = context.identity;
    const ownerType = identity?.userId
      ? "user"
      : identity?.sessionId
        ? "session"
        : "anonymous";
    const ownerId = identity?.userId ?? identity?.sessionId;
    void this.resultModel.create({
      ownerType,
      ...(ownerId ? { ownerId } : {}),
      surface: context.surface,
      context: {
        ...(context.query ? { query: context.query } : {}),
        ...(context.sourceProductIds
          ? { sourceProductIds: context.sourceProductIds }
          : {}),
      },
      items: result.items,
      strategy: result.strategy,
      modelVersion: result.modelVersion,
      expiresAt: new Date(
        Date.now() + env.RECOMMENDATION_RESULT_TTL_DAYS * 86_400_000,
      ),
    }).catch((error: unknown) => {
      logger.warn({ error, surface: context.surface }, "Failed to persist recommendation result");
    });
  }
}
