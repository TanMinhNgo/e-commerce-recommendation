import { describe, expect, it, vi } from "vitest";
import { useEventTracker } from "@/features/events/hooks/useEventTracker";
import { apiClient } from "@/lib/apiClient";

describe("useEventTracker", () => {
  it("deduplicates product views for the same page impression", () => {
    const request = vi
      .spyOn(apiClient, "request")
      .mockResolvedValue({ data: { id: "event-1" }, meta: null, error: null });
    const tracker = useEventTracker();

    tracker.trackViewOnce("507f1f77bcf86cd799439011", "catalog-test");
    tracker.trackViewOnce("507f1f77bcf86cd799439011", "catalog-test");

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      "recommendations/events",
      {
        method: "POST",
        json: {
          type: "view",
          productId: "507f1f77bcf86cd799439011",
          metadata: { impression: "catalog-test" },
        },
      },
    );
  });
});
