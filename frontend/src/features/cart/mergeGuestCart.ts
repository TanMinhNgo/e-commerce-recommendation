import type { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/apiError";
import { apiClient } from "@/lib/apiClient";
import {
  guestSessionManager,
  type GuestSessionManager,
} from "@/lib/guestSession";
import { queryKeys } from "@/lib/queryKeys";
import type { ApiMeta } from "@/types/api";

interface ApiRequester {
  request(
    input: string,
    options?: {
      method?: string;
      headers?: Record<string, string>;
    },
  ): Promise<{ data: unknown; meta?: ApiMeta | null }>;
}

interface MergeGuestCartOptions {
  userId: string;
  getToken: () => Promise<string | null>;
  queryClient: QueryClient;
  api?: ApiRequester;
  guestSessions?: GuestSessionManager;
}

export type GuestCartMergeResult =
  | { status: "already-merged" | "no-guest-session" | "not-authenticated" }
  | { status: "merged"; requestId?: string }
  | { status: "stock-conflict"; error: ApiError };

const MERGED_SESSION_PREFIX = "shoppy.merged-guest-cart";
const activeMerges = new Map<string, Promise<GuestCartMergeResult>>();

const getMarkerKey = (userId: string): string =>
  `${MERGED_SESSION_PREFIX}:${userId}`;

const invalidateOwnerQueries = async (queryClient: QueryClient): Promise<void> => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.cart }),
    queryClient.invalidateQueries({ queryKey: queryKeys.recommendations }),
    queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
    queryClient.invalidateQueries({ queryKey: queryKeys.profile }),
  ]);
};

const performMerge = async ({
  userId,
  getToken,
  queryClient,
  api,
  guestSessions,
}: Required<Pick<MergeGuestCartOptions, "api" | "guestSessions">> &
  Omit<MergeGuestCartOptions, "api" | "guestSessions">): Promise<GuestCartMergeResult> => {
  const guestSession = guestSessions.getStoredSession();
  if (!guestSession) {
    return { status: "no-guest-session" };
  }

  if (localStorage.getItem(getMarkerKey(userId)) === guestSession.sessionId) {
    return { status: "already-merged" };
  }

  const token = await getToken();
  if (!token) {
    return { status: "not-authenticated" };
  }

  try {
    const response = await api.request("api/v1/auth/merge-guest-cart", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "x-session-id": guestSession.sessionToken,
      },
    });

    localStorage.setItem(getMarkerKey(userId), guestSession.sessionId);
    guestSessions.clear();
    await invalidateOwnerQueries(queryClient);
    return {
      status: "merged",
      requestId: response.meta?.requestId,
    };
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.code === "CART_MERGE_STOCK_CONFLICT"
    ) {
      return { status: "stock-conflict", error };
    }
    throw error;
  }
};

export const mergeGuestCartAfterSignIn = (
  options: MergeGuestCartOptions,
): Promise<GuestCartMergeResult> => {
  const guestSessions = options.guestSessions ?? guestSessionManager;
  const guestSession = guestSessions.getStoredSession();
  if (!guestSession) {
    return Promise.resolve({ status: "no-guest-session" });
  }

  const mergeKey = `${options.userId}:${guestSession.sessionId}`;
  const existingMerge = activeMerges.get(mergeKey);
  if (existingMerge) {
    return existingMerge;
  }

  const merge = performMerge({
    ...options,
    api: options.api ?? apiClient,
    guestSessions,
  }).finally(() => {
    activeMerges.delete(mergeKey);
  });
  activeMerges.set(mergeKey, merge);
  return merge;
};
