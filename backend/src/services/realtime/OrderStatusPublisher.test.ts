import { describe, expect, it, vi } from "vitest";
import { OrderStatusPublisher } from "./OrderStatusPublisher.js";

describe("OrderStatusPublisher", () => {
  it("emits only to the authenticated user's room", () => {
    const emit = vi.fn();
    const to = vi.fn().mockReturnValue({ emit });
    const publisher = new OrderStatusPublisher();
    publisher.attach({ to } as never);
    const event = {
      orderId: "507f1f77bcf86cd799439011",
      orderNumber: "ORD-1",
      status: "paid" as const,
      paymentStatus: "paid" as const,
      reason: "shop_confirmed" as const,
      occurredAt: "2026-06-09T00:00:00.000Z",
    };

    publisher.publish({ userId: "user_123" }, event);

    expect(to).toHaveBeenCalledWith("orders:user:user_123");
    expect(emit).toHaveBeenCalledWith("order:status", event);
  });

  it("emits to both owner rooms when an order has user and guest identities", () => {
    const emit = vi.fn();
    const to = vi.fn().mockReturnValue({ emit });
    const publisher = new OrderStatusPublisher();
    publisher.attach({ to } as never);

    publisher.publish(
      { userId: "user_123", sessionId: "guest-session-1234" },
      {
        orderId: "507f1f77bcf86cd799439011",
        orderNumber: "ORD-1",
        status: "refunded",
        paymentStatus: "refunded",
        reason: "refund_completed",
        occurredAt: "2026-06-09T00:00:00.000Z",
      },
    );

    expect(to).toHaveBeenNthCalledWith(1, "orders:user:user_123");
    expect(to).toHaveBeenNthCalledWith(2, "orders:session:guest-session-1234");
  });
});
