import type { Request } from "express";
import { getAuth } from "@clerk/express";
import { isClerkConfigured } from "../config/env.js";
import { cartIdentitySchema, type CartIdentity } from "../types/schemas.js";
import { guestSessionService } from "../services/auth/GuestSessionService.js";

export const getRequestIdentity = (request: Request): CartIdentity => {
  const clerkUserId = isClerkConfigured ? getAuth(request).userId : null;
  return cartIdentitySchema.parse({
    userId: clerkUserId ?? undefined,
    sessionId: clerkUserId
      ? undefined
      : getOptionalGuestSessionId(request),
  });
};

export const getAuthenticatedUserId = (request: Request): string => {
  const auth = getAuth(request);
  return auth.userId ?? "";
};

export const getOptionalAuthenticatedUserId = (request: Request): string | undefined => {
  if (!isClerkConfigured) {
    return undefined;
  }
  return getAuth(request).userId ?? undefined;
};

export const getOptionalGuestSessionId = (request: Request): string | undefined => {
  const token = request.header("x-session-id");
  return token ? guestSessionService.verify(token) : undefined;
};
