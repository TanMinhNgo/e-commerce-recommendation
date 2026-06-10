import { describe, expect, it, vi } from "vitest";
import { requestIdGenerator } from "./observability.js";

describe("request correlation IDs", () => {
  it("preserves a valid caller-provided request ID", () => {
    const setHeader = vi.fn();

    expect(
      requestIdGenerator(
        { headers: { "x-request-id": "checkout-attempt-123" } },
        { setHeader },
      ),
    ).toBe("checkout-attempt-123");
    expect(setHeader).toHaveBeenCalledWith(
      "x-request-id",
      "checkout-attempt-123",
    );
  });

  it("replaces an unsafe request ID", () => {
    const setHeader = vi.fn();
    const requestId = requestIdGenerator(
      { headers: { "x-request-id": "bad id" } },
      { setHeader },
    );

    expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
  });
});
