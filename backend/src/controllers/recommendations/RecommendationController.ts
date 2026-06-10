import type { RequestHandler } from "express";
import { z } from "zod";
import { FeedService } from "../../services/recommendations/FeedService.js";
import { sendSuccess } from "../../utils/response.js";
import { getOptionalAuthenticatedUserId } from "../../utils/requestIdentity.js";
import {
  getOptionalGuestSessionId,
  getRequestIdentity,
} from "../../utils/requestIdentity.js";

const limitSchema = z.coerce.number().int().min(1).max(50).default(20);

export class RecommendationController {
  public constructor(private readonly feedService: FeedService) {}

  public readonly feed: RequestHandler = async (request, response) => {
    const limit = limitSchema.parse(request.query.limit);
    const userId = getOptionalAuthenticatedUserId(request);
    const sessionId = userId ? undefined : getOptionalGuestSessionId(request);
    const identity = userId ? { userId } : sessionId ? { sessionId } : undefined;
    const items = await this.feedService.getFeed(identity, limit);
    sendSuccess(response, items, {
      strategy: identity ? "personalized_ranked" : "trending_ranked",
      owner: userId ? "user" : sessionId ? "guest" : "anonymous",
    });
  };

  public readonly trending: RequestHandler = async (request, response) => {
    const limit = limitSchema.parse(request.query.limit);
    sendSuccess(response, await this.feedService.getTrending(limit), { strategy: "popularity" });
  };

  public readonly similar: RequestHandler = async (request, response) => {
    const limit = limitSchema.parse(request.query.limit);
    const productId = z.string().parse(request.params.id);
    sendSuccess(response, await this.feedService.getSimilar(productId, limit), {
      strategy: "content",
    });
  };

  public readonly cartUpsell: RequestHandler = async (request, response) => {
    const limit = limitSchema.parse(request.query.limit);
    sendSuccess(
      response,
      await this.feedService.getCartUpsell(getRequestIdentity(request), limit),
      { strategy: "cart_upsell_ranked" },
    );
  };
}
