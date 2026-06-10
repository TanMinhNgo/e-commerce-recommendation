import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

interface GuestSessionPayload {
  version: 1;
  sessionId: string;
  expiresAt: number;
}

export interface GuestSession {
  sessionId: string;
  sessionToken: string;
  expiresAt: string;
}

const encode = (value: string): string => Buffer.from(value).toString("base64url");
const decode = (value: string): string => Buffer.from(value, "base64url").toString("utf8");

export class GuestSessionService {
  public constructor(
    private readonly secret = env.GUEST_SESSION_SECRET,
    private readonly ttlSeconds = env.GUEST_SESSION_TTL_SECONDS,
  ) {}

  /** Issues a signed guest identity that can safely own carts, orders, and socket rooms. */
  public issue(now = new Date()): GuestSession {
    const expiresAt = new Date(now.getTime() + this.ttlSeconds * 1000);
    const payload: GuestSessionPayload = {
      version: 1,
      sessionId: randomUUID(),
      expiresAt: Math.floor(expiresAt.getTime() / 1000),
    };
    const encodedPayload = encode(JSON.stringify(payload));
    return {
      sessionId: payload.sessionId,
      sessionToken: `${encodedPayload}.${this.sign(encodedPayload)}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /** Verifies token integrity and expiry, then returns the server-owned guest id. */
  public verify(token: string, now = new Date()): string {
    const [encodedPayload, suppliedSignature, extra] = token.split(".");
    if (!encodedPayload || !suppliedSignature || extra !== undefined) {
      throw this.invalidToken();
    }

    const expectedSignature = this.sign(encodedPayload);
    const suppliedBuffer = Buffer.from(suppliedSignature);
    const expectedBuffer = Buffer.from(expectedSignature);
    if (
      suppliedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(suppliedBuffer, expectedBuffer)
    ) {
      throw this.invalidToken();
    }

    try {
      const payload = JSON.parse(decode(encodedPayload)) as Partial<GuestSessionPayload>;
      if (
        payload.version !== 1 ||
        typeof payload.sessionId !== "string" ||
        !/^[0-9a-f-]{36}$/i.test(payload.sessionId) ||
        typeof payload.expiresAt !== "number"
      ) {
        throw this.invalidToken();
      }
      if (payload.expiresAt <= Math.floor(now.getTime() / 1000)) {
        throw new AppError(401, "GUEST_SESSION_EXPIRED", "Guest session has expired");
      }
      return payload.sessionId;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw this.invalidToken();
    }
  }

  private sign(encodedPayload: string): string {
    return createHmac("sha256", this.secret).update(encodedPayload).digest("base64url");
  }

  private invalidToken(): AppError {
    return new AppError(401, "GUEST_SESSION_INVALID", "Guest session is invalid");
  }
}

export const guestSessionService = new GuestSessionService();
