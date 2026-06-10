import { createServer } from "node:http";
import { io as createClient } from "socket.io-client";
import { afterEach, describe, expect, it } from "vitest";
import { OrderStatusPublisher } from "../services/realtime/OrderStatusPublisher.js";
import { closeSocketServer, createSocketServer } from "./socket.js";
import { guestSessionService } from "../services/auth/GuestSessionService.js";

const openClients: Array<ReturnType<typeof createClient>> = [];

afterEach(() => {
  for (const client of openClients.splice(0)) {
    client.close();
  }
});

describe("Socket.IO order status", () => {
  it("authenticates a guest session and receives its room event", async () => {
    const httpServer = createServer();
    const publisher = new OrderStatusPublisher();
    const socketServer = await createSocketServer(httpServer, publisher);

    await new Promise<void>((resolve) => {
      httpServer.listen(0, "127.0.0.1", resolve);
    });
    const address = httpServer.address();
    if (!address || typeof address === "string") {
      throw new Error("Test HTTP server did not expose a TCP port");
    }

    const guestSession = guestSessionService.issue();
    const client = createClient(`http://127.0.0.1:${address.port}`, {
      auth: { guestSessionToken: guestSession.sessionToken },
      transports: ["websocket"],
    });
    openClients.push(client);
    await new Promise<void>((resolve, reject) => {
      client.once("connect", resolve);
      client.once("connect_error", reject);
    });

    const eventPromise = new Promise<unknown>((resolve) => {
      client.once("order:status", resolve);
    });
    publisher.publish(
      { sessionId: guestSession.sessionId },
      {
        orderId: "507f1f77bcf86cd799439011",
        orderNumber: "ORD-REALTIME-1",
        status: "processing",
        reason: "shop_confirmed",
        occurredAt: "2026-06-09T00:00:00.000Z",
      },
    );

    await expect(eventPromise).resolves.toMatchObject({
      orderNumber: "ORD-REALTIME-1",
      status: "processing",
      reason: "shop_confirmed",
    });

    await closeSocketServer(socketServer);
  });
});
