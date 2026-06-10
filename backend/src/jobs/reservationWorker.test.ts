import { describe, expect, it, vi } from "vitest";
import { runReservationSweep } from "./reservationWorker.js";

describe("reservation worker", () => {
  it("delegates an expired reservation sweep to the service", async () => {
    const releaseExpired = vi.fn().mockResolvedValue(3);

    await expect(runReservationSweep({ releaseExpired })).resolves.toBe(3);
    expect(releaseExpired).toHaveBeenCalledOnce();
  });

  it("propagates sweep failures so BullMQ can retry the job", async () => {
    const error = new Error("database unavailable");
    const releaseExpired = vi.fn().mockRejectedValue(error);

    await expect(runReservationSweep({ releaseExpired })).rejects.toBe(error);
  });
});
