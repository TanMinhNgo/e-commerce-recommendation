import { describe, expect, it, vi } from "vitest";
import { runRetraining } from "./retrainingWorker.js";

describe("retraining worker", () => {
  it("delegates retraining to the service", async () => {
    const result = {
      features: { users: 2, products: 10 },
      taskArns: ["task-1"],
    };
    const trigger = vi.fn().mockResolvedValue(result);

    await expect(runRetraining({ trigger })).resolves.toEqual(result);
    expect(trigger).toHaveBeenCalledOnce();
  });

  it("propagates failures so BullMQ can retry", async () => {
    const error = new Error("ECS unavailable");
    const trigger = vi.fn().mockRejectedValue(error);

    await expect(runRetraining({ trigger })).rejects.toBe(error);
  });
});
