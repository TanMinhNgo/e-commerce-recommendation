import {
  InvokeEndpointCommand,
  SageMakerRuntimeClient,
} from "@aws-sdk/client-sagemaker-runtime";
import { env } from "../../config/env.js";
import { logger } from "../../lib/logger.js";
import { RankingService } from "./RankingService.js";
import { RecommendationResultService } from "./RecommendationResultService.js";
import type {
  RecommendationCandidate,
  RecommendationRankingContext,
  RecommendationRankingResult,
} from "./recommendationTypes.js";

interface SageMakerSender {
  send(
    command: InvokeEndpointCommand,
    options?: { abortSignal?: AbortSignal },
  ): Promise<{ Body?: Uint8Array }>;
}

interface SageMakerResponse {
  scores?: Array<{ productId: string; score: number }>;
  predictions?: number[];
}

interface ScoringConfig {
  endpointName?: string;
  modelVersion: string;
  timeoutMs: number;
}

export class ScoringService {
  public constructor(
    private readonly rankingService = new RankingService(),
    private readonly client: SageMakerSender = new SageMakerRuntimeClient({
      region: env.AWS_REGION,
    }),
    private readonly resultService = new RecommendationResultService(),
    private readonly config: ScoringConfig = {
      ...(env.SAGEMAKER_ENDPOINT_NAME
        ? { endpointName: env.SAGEMAKER_ENDPOINT_NAME }
        : {}),
      modelVersion: env.SAGEMAKER_MODEL_VERSION,
      timeoutMs: env.SAGEMAKER_TIMEOUT_MS,
    },
  ) {}

  public async rank(
    candidates: RecommendationCandidate[],
    limit: number,
    context: RecommendationRankingContext,
  ): Promise<RecommendationRankingResult> {
    if (!this.config.endpointName || candidates.length === 0) {
      return this.finish(
        context,
        this.rankingService.rank(candidates, limit),
        "heuristic",
        this.config.modelVersion,
      );
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);
    try {
      const response = await this.client.send(
        new InvokeEndpointCommand({
          EndpointName: this.config.endpointName,
          ContentType: "application/json",
          Accept: "application/json",
          Body: Buffer.from(JSON.stringify({
            modelVersion: this.config.modelVersion,
            surface: context.surface,
            identity: context.identity ?? null,
            query: context.query ?? null,
            candidates,
          })),
        }),
        { abortSignal: controller.signal },
      );
      const parsed = JSON.parse(
        new TextDecoder().decode(response.Body ?? new Uint8Array()),
      ) as SageMakerResponse;
      const items = this.parseScores(parsed, candidates, limit);
      if (items.length === 0) {
        throw new Error("SageMaker response did not contain valid scores");
      }
      return this.finish(
        context,
        items,
        "sagemaker",
        this.config.modelVersion,
      );
    } catch (error) {
      logger.warn(
        { error, endpoint: this.config.endpointName, surface: context.surface },
        "SageMaker scoring failed; using heuristic fallback",
      );
      return this.finish(
        context,
        this.rankingService.rank(candidates, limit),
        "fallback",
        this.config.modelVersion,
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  private parseScores(
    response: SageMakerResponse,
    candidates: RecommendationCandidate[],
    limit: number,
  ) {
    const reasons = new Map(
      candidates.map((candidate) => [candidate.productId, candidate.reasons]),
    );
    const scores = response.scores ??
      response.predictions?.map((score, index) => ({
        productId: candidates[index]?.productId ?? "",
        score,
      })) ??
      [];
    return scores
      .filter(
        (item) =>
          reasons.has(item.productId) &&
          Number.isFinite(item.score),
      )
      .map((item) => ({
        productId: item.productId,
        score: item.score,
        reasons: reasons.get(item.productId) ?? [],
      }))
      .sort((left, right) => right.score - left.score)
      .slice(0, limit);
  }

  private finish(
    context: RecommendationRankingContext,
    items: RecommendationRankingResult["items"],
    strategy: RecommendationRankingResult["strategy"],
    modelVersion: string,
  ): RecommendationRankingResult {
    const result = { items, strategy, modelVersion };
    this.resultService.recordAsync(context, result);
    return result;
  }
}
