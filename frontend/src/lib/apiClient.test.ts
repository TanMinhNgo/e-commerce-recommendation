import type { KyInstance, Options } from "ky";
import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "@/lib/apiClient";
import { ApiError } from "@/lib/apiError";
import type { GuestSessionManager } from "@/lib/guestSession";

const guestSession = {
  sessionId: "d69f261c-cc7c-4b33-a917-3fd127e20a2e",
  sessionToken: "guest-token",
  expiresAt: "2026-06-11T12:00:00.000Z",
};

const createGuestSessions = () => {
  const getValidSession = vi.fn().mockResolvedValue(guestSession);
  return {
    getValidSession,
    manager: { getValidSession } as unknown as GuestSessionManager,
  };
};

const createClient = (
  response: Response,
): {
  client: KyInstance;
  request: ReturnType<typeof vi.fn>;
} => {
  const request = vi.fn().mockResolvedValue(response);
  return {
    client: request as unknown as KyInstance,
    request,
  };
};

const getSentHeaders = (request: ReturnType<typeof vi.fn>): Headers => {
  const options = request.mock.calls[0]?.[1] as Options;
  return options.headers as Headers;
};

describe("createApiClient", () => {
  it("uses the signed guest token and retains the response request ID", async () => {
    const { manager: guestSessions } = createGuestSessions();
    const { client, request } = createClient(new Response(JSON.stringify({
      data: { ok: true },
      meta: null,
      error: null,
    }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "x-request-id": "server-request-123",
      },
    }));
    const api = createApiClient({
      apiUrl: "https://api.example.com",
      client,
      guestSessions,
    });

    const result = await api.request<{ ok: boolean }>("api/v1/cart");

    expect(getSentHeaders(request).get("x-session-id")).toBe("guest-token");
    expect(result.meta?.requestId).toBe("server-request-123");
  });

  it("prefers Clerk auth and adds a request ID to mutations", async () => {
    const {
      getValidSession,
      manager: guestSessions,
    } = createGuestSessions();
    const { client, request } = createClient(new Response(JSON.stringify({
      data: { ok: true },
      meta: null,
      error: null,
    }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    const api = createApiClient({
      apiUrl: "https://api.example.com",
      client,
      getClerkToken: () => Promise.resolve("clerk-token"),
      guestSessions,
    });

    await api.request("api/v1/cart/items", { method: "POST" });

    const headers = getSentHeaders(request);
    expect(headers.get("authorization")).toBe("Bearer clerk-token");
    expect(headers.get("x-session-id")).toBeNull();
    expect(headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    expect(getValidSession).not.toHaveBeenCalled();
  });

  it("keeps an explicit guest token for authenticated cart merge", async () => {
    const { client, request } = createClient(new Response(JSON.stringify({
      data: { items: [] },
      meta: null,
      error: null,
    }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    const api = createApiClient({
      apiUrl: "https://api.example.com",
      client,
      getClerkToken: () => Promise.resolve("clerk-token"),
      guestSessions: createGuestSessions().manager,
    });

    await api.request("api/v1/auth/merge-guest-cart", {
      method: "POST",
      headers: { "x-session-id": "previous-guest-token" },
    });

    const headers = getSentHeaders(request);
    expect(headers.get("authorization")).toBe("Bearer clerk-token");
    expect(headers.get("x-session-id")).toBe("previous-guest-token");
  });

  it("throws a typed API error with backend details and request ID", async () => {
    const { client } = createClient(new Response(JSON.stringify({
      data: null,
      meta: null,
      error: {
        code: "CART_MERGE_STOCK_CONFLICT",
        message: "Merged quantity exceeds stock",
        details: { maxQuantity: 2 },
      },
    }), {
      status: 409,
      headers: {
        "content-type": "application/json",
        "x-request-id": "merge-request-123",
      },
    }));
    const api = createApiClient({
      apiUrl: "https://api.example.com",
      client,
      guestSessions: createGuestSessions().manager,
    });

    const error = await api
      .request("api/v1/auth/merge-guest-cart", { method: "POST" })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: "CART_MERGE_STOCK_CONFLICT",
      requestId: "merge-request-123",
      details: { maxQuantity: 2 },
    });
  });
});
