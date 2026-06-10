import { describe, expect, it, vi } from "vitest";
import { OrderEmailService } from "./OrderEmailService.js";

describe("OrderEmailService", () => {
  it("sends an escaped, idempotent order status email", async () => {
    const send = vi.fn().mockResolvedValue({
      data: { id: "email-1" },
      error: null,
    });
    const service = new OrderEmailService(() => ({ emails: { send } }));

    await expect(
      service.send(
        {
          _id: "order-1",
          orderNumber: "ORD-1",
          email: "buyer@example.com",
          status: "delivery_failed",
          total: 12_900,
          currency: "usd",
          updatedAt: new Date("2026-06-09T00:00:00.000Z"),
          shippingAddress: { fullName: "<Buyer>" },
          fulfillment: { deliveryFailureReason: "<unsafe>" },
        },
        "delivery_failed",
      ),
    ).resolves.toBe("email-1");

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: ["buyer@example.com"],
        subject: expect.stringContaining("ORD-1"),
        html: expect.stringContaining("&lt;unsafe&gt;"),
        tags: expect.arrayContaining([
          { name: "order_id", value: "order-1" },
          { name: "status", value: "delivery_failed" },
        ]),
      }),
      {
        idempotencyKey: `delivery_failed/order-1/${new Date(
          "2026-06-09T00:00:00.000Z",
        ).getTime()}`,
      },
    );
  });

  it("throws when Resend returns an API error", async () => {
    const service = new OrderEmailService(() => ({
      emails: {
        send: vi.fn().mockResolvedValue({
          data: null,
          error: { message: "rate limited" },
        }),
      },
    }));

    await expect(
      service.send(
        {
          _id: "order-1",
          orderNumber: "ORD-1",
          email: "buyer@example.com",
          status: "paid",
          total: 1_000,
          currency: "usd",
        },
        "payment_confirmed",
      ),
    ).rejects.toThrow("rate limited");
  });
});
