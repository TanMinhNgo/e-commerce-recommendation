import { beforeEach, describe, expect, it, vi } from "vitest";

const io = vi.fn();

vi.mock("socket.io-client", () => ({ io }));

describe("createOrderSocket", () => {
  beforeEach(() => {
    io.mockReset();
  });

  it("connects with owner credentials and automatic reconnect", async () => {
    const socket = { disconnect: vi.fn() };
    io.mockReturnValue(socket);
    const { createOrderSocket } = await import("@/lib/orderSocket");

    const result = createOrderSocket({
      apiUrl: "http://localhost:4000",
      auth: { guestSessionToken: "signed-session" },
    });

    expect(io).toHaveBeenCalledWith("http://localhost:4000", {
      auth: { guestSessionToken: "signed-session" },
      autoConnect: true,
      reconnection: true,
    });
    expect(result).toBe(socket);
  });
});
