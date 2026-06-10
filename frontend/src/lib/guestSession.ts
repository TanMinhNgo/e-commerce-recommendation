import ky, { type KyInstance } from "ky";
import type { ApiSuccess } from "@/types/api";
import { clientEnv } from "@/lib/env";

export interface GuestSession {
  sessionId: string;
  sessionToken: string;
  expiresAt: string;
}

interface GuestSessionManagerOptions {
  apiUrl: string;
  client?: KyInstance;
  now?: () => number;
  storage?: Storage;
}

const STORAGE_KEY = "shoppy.guest-session";
const EXPIRY_BUFFER_MS = 60_000;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const parseGuestSession = (value: unknown): GuestSession => {
  if (!value || typeof value !== "object") {
    throw new Error("Guest session must be an object.");
  }

  const candidate = value as Partial<GuestSession>;
  if (
    typeof candidate.sessionId !== "string" ||
    !UUID_PATTERN.test(candidate.sessionId) ||
    typeof candidate.sessionToken !== "string" ||
    candidate.sessionToken.length === 0 ||
    typeof candidate.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(candidate.expiresAt))
  ) {
    throw new Error("Guest session response is invalid.");
  }

  return {
    sessionId: candidate.sessionId,
    sessionToken: candidate.sessionToken,
    expiresAt: candidate.expiresAt,
  };
};

export class GuestSessionManager {
  private readonly client: KyInstance;
  private readonly now: () => number;
  private readonly storage: Storage;
  private pendingSession?: Promise<GuestSession>;

  public constructor({
    apiUrl,
    client = ky.create({ prefix: apiUrl }),
    now = Date.now,
    storage = window.localStorage,
  }: GuestSessionManagerOptions) {
    this.client = client;
    this.now = now;
    this.storage = storage;
  }

  public clear(): void {
    this.storage.removeItem(STORAGE_KEY);
  }

  public getStoredSession(): GuestSession | null {
    const value = this.storage.getItem(STORAGE_KEY);
    if (!value) {
      return null;
    }

    try {
      return parseGuestSession(JSON.parse(value));
    } catch {
      this.clear();
      return null;
    }
  }

  public async getValidSession(): Promise<GuestSession> {
    const storedSession = this.getStoredSession();
    if (
      storedSession &&
      Date.parse(storedSession.expiresAt) - EXPIRY_BUFFER_MS > this.now()
    ) {
      return storedSession;
    }

    this.pendingSession ??= this.issueSession().finally(() => {
      this.pendingSession = undefined;
    });
    return this.pendingSession;
  }

  private async issueSession(): Promise<GuestSession> {
    const envelope = await this.client
      .post("api/v1/auth/guest-session")
      .json<ApiSuccess<GuestSession>>();
    const session = parseGuestSession(envelope.data);
    this.storage.setItem(STORAGE_KEY, JSON.stringify(session));
    return session;
  }
}

export const guestSessionManager = new GuestSessionManager({
  apiUrl: clientEnv.VITE_API_URL,
});
