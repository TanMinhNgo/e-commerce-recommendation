import { describe, expect, it, vi } from "vitest";
import { runEmailJob } from "./emailWorker.js";

describe("email worker", () => {
  it("loads and sends the queued order email through its service", async () => {
    const sendByOrderId = vi.fn().mockResolvedValue("email-1");

    await expect(
      runEmailJob(
        { sendByOrderId },
        {
          orderId: "507f1f77bcf86cd799439011",
          reason: "payment_confirmed",
          version: "1",
        },
      ),
    ).resolves.toBe("email-1");
    expect(sendByOrderId).toHaveBeenCalledWith(
      "507f1f77bcf86cd799439011",
      "payment_confirmed",
    );
  });

  it("propagates send failures so BullMQ retries", async () => {
    const error = new Error("Resend unavailable");
    const sendByOrderId = vi.fn().mockRejectedValue(error);

    await expect(
      runEmailJob(
        { sendByOrderId },
        {
          orderId: "507f1f77bcf86cd799439011",
          reason: "payment_confirmed",
          version: "1",
        },
      ),
    ).rejects.toBe(error);
  });
});
