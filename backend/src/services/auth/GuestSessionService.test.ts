import { describe, expect, it } from "vitest";
import { GuestSessionService } from "./GuestSessionService.js";

describe("GuestSessionService", () => {
  it("issues and verifies a signed guest session", () => {
    const service = new GuestSessionService("a".repeat(32), 3600);
    const issued = service.issue(new Date("2026-06-09T00:00:00.000Z"));

    expect(
      service.verify(issued.sessionToken, new Date("2026-06-09T00:30:00.000Z")),
    ).toBe(issued.sessionId);
  });

  it("rejects a modified token", () => {
    const service = new GuestSessionService("a".repeat(32), 3600);
    const issued = service.issue(new Date("2026-06-09T00:00:00.000Z"));
    const modified = `${issued.sessionToken.slice(0, -1)}x`;

    expect(() => service.verify(modified)).toThrowError(
      expect.objectContaining({ code: "GUEST_SESSION_INVALID" }),
    );
  });

  it("rejects an expired token", () => {
    const service = new GuestSessionService("a".repeat(32), 3600);
    const issued = service.issue(new Date("2026-06-09T00:00:00.000Z"));

    expect(() =>
      service.verify(issued.sessionToken, new Date("2026-06-09T01:00:01.000Z")),
    ).toThrowError(expect.objectContaining({ code: "GUEST_SESSION_EXPIRED" }));
  });
});
