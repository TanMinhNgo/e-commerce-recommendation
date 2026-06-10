import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRecommendationCache } from "./RecommendationCache.js";

describe("MemoryRecommendationCache", () => {
  afterEach(() => vi.useRealTimers());

  it("expires cached values after their TTL", async () => {
    vi.useFakeTimers();
    const cache = new MemoryRecommendationCache();
    await cache.set("feed:user-1", [{ id: "product-1" }], 10);

    await expect(cache.get("feed:user-1")).resolves.toEqual([{ id: "product-1" }]);
    vi.advanceTimersByTime(10_001);
    await expect(cache.get("feed:user-1")).resolves.toBeNull();
  });
});
