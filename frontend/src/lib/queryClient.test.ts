import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/apiError";
import { queryClient } from "@/lib/queryClient";

describe("queryClient", () => {
  it("uses bounded retries and does not retry mutations", () => {
    const queryDefaults = queryClient.getDefaultOptions().queries;
    const mutationDefaults = queryClient.getDefaultOptions().mutations;

    expect(queryDefaults?.refetchOnWindowFocus).toBe(false);
    expect(queryDefaults?.staleTime).toBe(30_000);
    expect(mutationDefaults?.retry).toBe(false);
  });

  it("does not retry non-transient API client errors", () => {
    const retry = queryClient.getDefaultOptions().queries?.retry;
    if (typeof retry !== "function") {
      throw new Error("Expected query retry to be a function.");
    }

    expect(retry(0, new ApiError(400, {
      code: "VALIDATION_ERROR",
      message: "Invalid input",
    }))).toBe(false);
    expect(retry(0, new ApiError(429, {
      code: "RATE_LIMITED",
      message: "Try again later",
    }))).toBe(true);
  });
});
