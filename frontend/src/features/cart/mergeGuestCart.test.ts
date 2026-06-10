import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/apiError";
import {
  mergeGuestCartAfterSignIn,
  type GuestCartMergeResult,
} from "@/features/cart/mergeGuestCart";
import type { GuestSessionManager } from "@/lib/guestSession";

const guestSession = {
  sessionId: "d69f261c-cc7c-4b33-a917-3fd127e20a2e",
  sessionToken: "signed-guest-token",
  expiresAt: "2026-06-11T12:00:00.000Z",
};

const createGuestSessions = () => {
  const clear = vi.fn();
  const getStoredSession = vi.fn().mockReturnValue(guestSession);
  return {
    clear,
    getStoredSession,
    manager: {
      clear,
      getStoredSession,
    } as unknown as GuestSessionManager,
  };
};

const createQueryClient = () => {
  const queryClient = new QueryClient();
  const invalidateQueries = vi
    .spyOn(queryClient, "invalidateQueries")
    .mockResolvedValue();
  return { invalidateQueries, queryClient };
};

describe("mergeGuestCartAfterSignIn", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("clears the guest identity and invalidates owner queries after success", async () => {
    const { clear, manager } = createGuestSessions();
    const { invalidateQueries, queryClient } = createQueryClient();
    const request = vi.fn().mockResolvedValue({
      data: { items: [] },
      meta: { requestId: "merge-request-123" },
    });

    const result = await mergeGuestCartAfterSignIn({
      userId: "user_123",
      getToken: () => Promise.resolve("clerk-token"),
      queryClient,
      api: { request },
      guestSessions: manager,
    });

    expect(result).toEqual({
      status: "merged",
      requestId: "merge-request-123",
    });
    expect(request).toHaveBeenCalledWith("api/v1/auth/merge-guest-cart", {
      method: "POST",
      headers: {
        authorization: "Bearer clerk-token",
        "x-session-id": "signed-guest-token",
      },
    });
    expect(clear).toHaveBeenCalledOnce();
    expect(invalidateQueries).toHaveBeenCalledTimes(4);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["cart"] });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["recommendations"],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["orders"] });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["profile"] });
  });

  it("preserves the guest identity when stock prevents an atomic merge", async () => {
    const { clear, manager } = createGuestSessions();
    const { invalidateQueries, queryClient } = createQueryClient();
    const conflict = new ApiError(409, {
      code: "CART_MERGE_STOCK_CONFLICT",
      message: "Merged quantity exceeds stock",
    }, "conflict-request-123");
    const request = vi.fn().mockRejectedValue(conflict);

    const result = await mergeGuestCartAfterSignIn({
      userId: "user_123",
      getToken: () => Promise.resolve("clerk-token"),
      queryClient,
      api: { request },
      guestSessions: manager,
    });

    expect(result).toEqual<GuestCartMergeResult>({
      status: "stock-conflict",
      error: conflict,
    });
    expect(clear).not.toHaveBeenCalled();
    expect(invalidateQueries).not.toHaveBeenCalled();
    expect(localStorage.getItem("shoppy.merged-guest-cart:user_123")).toBeNull();
  });

  it("deduplicates simultaneous merge triggers for the same user and guest", async () => {
    const { manager } = createGuestSessions();
    const { queryClient } = createQueryClient();
    const request = vi.fn().mockResolvedValue({
      data: { items: [] },
      meta: null,
    });
    const options = {
      userId: "user_123",
      getToken: () => Promise.resolve("clerk-token"),
      queryClient,
      api: { request },
      guestSessions: manager,
    };

    const [first, second] = await Promise.all([
      mergeGuestCartAfterSignIn(options),
      mergeGuestCartAfterSignIn(options),
    ]);

    expect(first.status).toBe("merged");
    expect(second.status).toBe("merged");
    expect(request).toHaveBeenCalledOnce();
  });
});
