import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { User } from "../models/user/User.js";
import type { ActorRole } from "../types/actor.js";
import { AppError } from "../utils/AppError.js";

/** Requires a synchronized Clerk user whose local role is in the allowed set. */
export const requireRoles = (...allowedRoles: ActorRole[]): RequestHandler =>
  async (request, response, next) => {
    const userId = getAuth(request).userId;
    if (!userId) {
      next(new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required"));
      return;
    }

    const user = await User.findOne({ clerkId: userId, deletedAt: null })
      .select("clerkId role")
      .lean()
      .exec();
    if (!user) {
      next(new AppError(403, "USER_NOT_SYNCHRONIZED", "User profile is not synchronized"));
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      next(new AppError(403, "ROLE_FORBIDDEN", "Your role cannot perform this action"));
      return;
    }

    response.locals.actor = { userId: user.clerkId, role: user.role };
    next();
  };
