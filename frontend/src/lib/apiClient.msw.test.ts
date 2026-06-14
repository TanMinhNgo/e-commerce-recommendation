import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { createApiClient } from "@/lib/apiClient";
import { server } from "@/test/server";
import type { GuestSessionManager } from "@/lib/guestSession";

describe("createApiClient with MSW", () => {
  it("parses a real intercepted API envelope and sends guest auth", async () => {
    server.use(
      http.get("http://localhost:4000/api/v1/cart", ({ request }) => {
        expect(request.headers.get("x-session-id")).toBe("signed-guest-token");
        return HttpResponse.json({
          data: { itemCount: 0 },
          meta: null,
          error: null,
        });
      }),
    );
    const guestSessions = {
      getValidSession: () =>
        Promise.resolve({
          sessionId: "guest-1",
          sessionToken: "signed-guest-token",
          expiresAt: "2026-07-01T00:00:00.000Z",
        }),
    } as GuestSessionManager;
    const client = createApiClient({
      apiUrl: "http://localhost:4000",
      guestSessions,
    });

    await expect(client.request<{ itemCount: number }>("api/v1/cart")).resolves.toMatchObject({
      data: { itemCount: 0 },
      error: null,
    });
  });
});
