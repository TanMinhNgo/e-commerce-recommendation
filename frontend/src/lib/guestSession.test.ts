import type { KyInstance } from "ky";
import { describe, expect, it, vi } from "vitest";
import {
  GuestSessionManager,
  type GuestSession,
} from "@/lib/guestSession";

const validSession: GuestSession = {
  sessionId: "d69f261c-cc7c-4b33-a917-3fd127e20a2e",
  sessionToken: "signed-token",
  expiresAt: "2026-06-11T12:00:00.000Z",
};

const createIssuingClient = (session = validSession) => {
  const json = vi.fn().mockResolvedValue({
    data: session,
    meta: null,
    error: null,
  });
  const post = vi.fn().mockReturnValue({ json });
  return {
    client: { post } as unknown as KyInstance,
    post,
  };
};

describe("GuestSessionManager", () => {
  it("reuses a stored session that is not near expiry", async () => {
    localStorage.setItem("shoppy.guest-session", JSON.stringify(validSession));
    const { client, post } = createIssuingClient();
    const manager = new GuestSessionManager({
      apiUrl: "https://api.example.com",
      client,
      now: () => Date.parse("2026-06-11T10:00:00.000Z"),
    });

    await expect(manager.getValidSession()).resolves.toEqual(validSession);
    expect(post).not.toHaveBeenCalled();
  });

  it("renews an expired session and deduplicates concurrent requests", async () => {
    localStorage.setItem(
      "shoppy.guest-session",
      JSON.stringify({
        ...validSession,
        expiresAt: "2026-06-11T09:59:00.000Z",
      }),
    );
    const { client, post } = createIssuingClient();
    const manager = new GuestSessionManager({
      apiUrl: "https://api.example.com",
      client,
      now: () => Date.parse("2026-06-11T10:00:00.000Z"),
    });

    const [first, second] = await Promise.all([
      manager.getValidSession(),
      manager.getValidSession(),
    ]);

    expect(first).toEqual(validSession);
    expect(second).toEqual(validSession);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith("api/v1/auth/guest-session");
    expect(manager.getStoredSession()).toEqual(validSession);
  });
});
