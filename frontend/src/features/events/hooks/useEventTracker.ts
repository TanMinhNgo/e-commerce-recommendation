import { apiClient } from "@/lib/apiClient";

export type ClientEventType = "view" | "click" | "like" | "search" | "addToCart";

type EventMetadata = Record<string, unknown>;

const trackedViews = new Set<string>();

const track = (
  type: ClientEventType,
  productId?: string,
  metadata: EventMetadata = {},
): void => {
  void apiClient
    .request<{ id: string }>("recommendations/events", {
      method: "POST",
      json: {
        type,
        ...(productId ? { productId } : {}),
        metadata,
      },
    })
    .catch(() => undefined);
};

const trackViewOnce = (productId: string, impression = "default"): void => {
  const key = `${impression}:${productId}`;
  if (trackedViews.has(key)) {
    return;
  }
  trackedViews.add(key);
  track("view", productId, { impression });
};

const eventTracker = { track, trackViewOnce };

export const useEventTracker = () => eventTracker;
