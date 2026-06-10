import { clerkMiddleware, getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { env, isClerkConfigured } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export const createClerkAuthentication = (): RequestHandler | null => {
  if (!isClerkConfigured) {
    return null;
  }
  const publishableKey = env.CLERK_PUBLISHABLE_KEY;
  const secretKey = env.CLERK_SECRET_KEY;
  if (!publishableKey || !secretKey) {
    return null;
  }
  return clerkMiddleware({
    publishableKey,
    secretKey,
    authorizedParties: env.CLERK_AUTHORIZED_PARTIES.split(",").map((party) => party.trim()),
  });
};

export const requireClerkAuth: RequestHandler = (request, _response, next) => {
  if (!isClerkConfigured) {
    next(new AppError(503, "AUTH_NOT_CONFIGURED", "Clerk authentication is not configured"));
    return;
  }
  const auth = getAuth(request);
  if (!auth.userId) {
    next(new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required"));
    return;
  }
  next();
};
