import type { RequestHandler } from "express";
import { EventService } from "../../services/recommendations/EventService.js";
import { sendSuccess } from "../../utils/response.js";
import { behaviorEventInputSchema } from "../../types/schemas.js";
import {
  getOptionalAuthenticatedUserId,
  getOptionalGuestSessionId,
} from "../../utils/requestIdentity.js";
import { AppError } from "../../utils/AppError.js";

export class EventController {
  public constructor(private readonly eventService: EventService) {}

  public readonly ingest: RequestHandler = async (request, response) => {
    const userId = getOptionalAuthenticatedUserId(request);
    const sessionId = getOptionalGuestSessionId(request);
    if (!userId && !sessionId) {
      throw new AppError(
        400,
        "IDENTITY_REQUIRED",
        "Authentication or x-session-id header is required",
      );
    }
    const input = behaviorEventInputSchema.parse({
      ...request.body,
      ...(userId ? { userId } : { sessionId }),
    });
    const event = await this.eventService.ingest(input);
    sendSuccess(response, { id: event._id }, null, 202);
  };
}
