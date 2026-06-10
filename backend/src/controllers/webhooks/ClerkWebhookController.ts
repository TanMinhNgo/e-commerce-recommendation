import { verifyWebhook } from "@clerk/express/webhooks";
import type { RequestHandler } from "express";
import { env } from "../../config/env.js";
import type { UserService } from "../../services/user/UserService.js";
import { AppError } from "../../utils/AppError.js";
import { sendSuccess } from "../../utils/response.js";

export class ClerkWebhookController {
  public constructor(private readonly userService: UserService) {}

  public readonly handle: RequestHandler = async (request, response) => {
    if (!env.CLERK_WEBHOOK_SIGNING_SECRET) {
      throw new AppError(
        503,
        "CLERK_WEBHOOK_NOT_CONFIGURED",
        "Clerk webhook signing secret is not configured",
      );
    }
    try {
      const event = await verifyWebhook(request, {
        signingSecret: env.CLERK_WEBHOOK_SIGNING_SECRET,
      });
      await this.userService.syncWebhook(event);
      sendSuccess(response, { received: true, type: event.type });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(400, "CLERK_WEBHOOK_INVALID", "Invalid Clerk webhook signature");
    }
  };
}
