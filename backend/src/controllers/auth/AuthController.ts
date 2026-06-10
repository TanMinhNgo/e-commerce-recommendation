import type { RequestHandler } from "express";
import type { CartService } from "../../services/shop/CartService.js";
import type { UserService } from "../../services/user/UserService.js";
import { AppError } from "../../utils/AppError.js";
import { getAuthenticatedUserId } from "../../utils/requestIdentity.js";
import { getOptionalGuestSessionId } from "../../utils/requestIdentity.js";
import type { GuestSessionService } from "../../services/auth/GuestSessionService.js";
import { sendSuccess } from "../../utils/response.js";

export class AuthController {
  public constructor(
    private readonly userService: UserService,
    private readonly cartService: CartService,
    private readonly guestSessionService: GuestSessionService,
  ) {}

  public readonly createGuestSession: RequestHandler = async (_request, response) => {
    sendSuccess(response, this.guestSessionService.issue(), null, 201);
  };

  public readonly me: RequestHandler = async (request, response) => {
    const userId = getAuthenticatedUserId(request);
    sendSuccess(response, {
      userId,
      profile: await this.userService.getByClerkId(userId),
    });
  };

  public readonly mergeGuestCart: RequestHandler = async (request, response) => {
    const userId = getAuthenticatedUserId(request);
    const sessionId = getOptionalGuestSessionId(request);
    if (!sessionId) {
      throw new AppError(400, "SESSION_ID_REQUIRED", "x-session-id header is required");
    }
    sendSuccess(response, await this.cartService.mergeGuestCart(userId, sessionId));
  };
}
