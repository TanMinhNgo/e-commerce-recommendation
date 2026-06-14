import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { profileQueryOptions } from "@/features/account/queries/profileQueries";
import { apiClient } from "@/lib/apiClient";

describe("profileQueryOptions", () => {
  it("loads the synchronized commerce profile from auth/me", async () => {
    const profile = {
      clerkUserId: "user_123",
      profile: {
        role: "shop_staff" as const,
        email: "staff@example.com",
      },
    };
    const request = vi.spyOn(apiClient, "request").mockResolvedValue({
      data: profile,
      meta: null,
      error: null,
    });
    const queryClient = new QueryClient();

    await expect(queryClient.fetchQuery(profileQueryOptions)).resolves.toEqual(profile);
    expect(request).toHaveBeenCalledWith("auth/me");
  });
});
