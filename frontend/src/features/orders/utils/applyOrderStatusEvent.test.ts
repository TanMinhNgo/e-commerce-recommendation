import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import type { Order } from "@/features/orders/types";
import { applyOrderStatusEvent } from "@/features/orders/utils/applyOrderStatusEvent";
import { queryKeys } from "@/lib/queryKeys";

const order: Order = {
  _id: "507f1f77bcf86cd799439011",
  orderNumber: "ORD-1",
  email: "buyer@example.com",
  status: "pending",
  items: [],
  subtotal: 1000,
  originalSubtotal: 1000,
  productDiscount: 0,
  discount: 0,
  shipping: 0,
  total: 1000,
  currency: "usd",
  shippingAddress: {
    fullName: "Buyer",
    line1: "1 Main",
    city: "Austin",
    state: "Texas",
    postalCode: "78701",
    country: "US",
  },
  createdAt: "2026-06-12T00:00:00.000Z",
  updatedAt: "2026-06-12T00:00:00.000Z",
};

describe("applyOrderStatusEvent", () => {
  it("patches both order list and detail caches", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.orders, [order]);
    queryClient.setQueryData([...queryKeys.orders, "detail", order._id], order);

    applyOrderStatusEvent(queryClient, {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: "paid",
      paymentStatus: "paid",
      reason: "payment_confirmed",
      occurredAt: "2026-06-12T01:00:00.000Z",
    });

    expect(queryClient.getQueryData<Order[]>(queryKeys.orders)?.[0]?.status).toBe(
      "paid",
    );
    expect(
      queryClient.getQueryData<Order>([
        ...queryKeys.orders,
        "detail",
        order._id,
      ])?.paymentStatus,
    ).toBe("paid");
  });
});
