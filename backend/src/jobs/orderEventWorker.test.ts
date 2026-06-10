import { describe, expect, it, vi } from "vitest";
import { runOrderEvent } from "./orderEventWorker.js";

describe("order event worker", () => {
  it("delivers the queued event through the direct publisher path", () => {
    const publishDirect = vi.fn();
    const job = {
      recipient: { userId: "user-1" },
      event: {
        orderId: "507f1f77bcf86cd799439011",
        orderNumber: "ORD-1",
        status: "processing" as const,
        reason: "shop_confirmed" as const,
        occurredAt: "2026-06-10T00:00:00.000Z",
      },
    };

    runOrderEvent({ publishDirect }, job);

    expect(publishDirect).toHaveBeenCalledWith(job.recipient, job.event);
  });
});
