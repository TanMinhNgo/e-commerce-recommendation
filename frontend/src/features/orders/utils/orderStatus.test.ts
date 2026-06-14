import { describe, expect, it } from "vitest";
import type { OrderStatus } from "@/types/orderRealtime";
import { getOrderStatusContent } from "@/features/orders/utils/orderStatus";

describe("order status localization", () => {
  it("maps every backend order status", () => {
    const statuses: OrderStatus[] = [
      "pending",
      "paid",
      "payment_review",
      "refund_pending",
      "processing",
      "ready_for_pickup",
      "shipping",
      "delivered",
      "delivery_failed",
      "refund_requested",
      "refunded",
      "cancelled",
    ];

    for (const status of statuses) {
      expect(getOrderStatusContent(status).label.length).toBeGreaterThan(0);
      expect(getOrderStatusContent(status).description.length).toBeGreaterThan(0);
    }
  });
});
