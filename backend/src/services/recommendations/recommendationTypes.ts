import type { CartIdentity } from "../../types/schemas.js";

export type RecommendationIdentity = CartIdentity;

export interface RecommendationCandidate {
  productId: string;
  sharedCategoryCount: number;
  sharedTagCount: number;
  interactionScore: number;
  popularityScore: number;
  ageDays: number;
  isOnSale: boolean;
  searchScore?: number;
  reasons: string[];
}

export interface RankedRecommendation {
  productId: string;
  score: number;
  reasons: string[];
}

export type RecommendationSurface =
  | "feed"
  | "trending"
  | "similar"
  | "cart_upsell"
  | "search";

export type RecommendationStrategy = "heuristic" | "sagemaker" | "fallback";

export interface RecommendationRankingContext {
  identity?: RecommendationIdentity;
  surface: RecommendationSurface;
  query?: string;
  sourceProductIds?: string[];
}

export interface RecommendationRankingResult {
  items: RankedRecommendation[];
  strategy: RecommendationStrategy;
  modelVersion: string;
}

export const getRecommendationOwner = (identity: RecommendationIdentity): string =>
  identity.userId ? `user:${identity.userId}` : `session:${identity.sessionId}`;
