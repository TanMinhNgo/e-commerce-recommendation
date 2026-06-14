import { verifyToken } from "@clerk/backend";
import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { Redis } from "ioredis";
import { z } from "zod";
import { env, isClerkConfigured } from "../config/env.js";
import { logger } from "./logger.js";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
} from "../types/realtime.js";
import type { OrderStatusPublisher } from "../services/realtime/OrderStatusPublisher.js";
import { guestSessionService } from "../services/auth/GuestSessionService.js";
import { User } from "../models/user/User.js";

const socketAuthSchema = z.object({
  token: z.string().trim().min(1).optional(),
  guestSessionToken: z.string().trim().min(1).optional(),
}).refine((value) => value.token || value.guestSessionToken, {
  message: "A Clerk token or signed guest session token is required",
});

type OrderSocketServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

const adapterClients = new WeakMap<
  OrderSocketServer,
  { publisher: Redis; subscriber: Redis }
>();

/** Attaches the authenticated order-status Socket.IO server to the API HTTP server. */
export const createSocketServer = async (
  httpServer: HttpServer,
  publisher: OrderStatusPublisher,
): Promise<OrderSocketServer> => {
  const io: OrderSocketServer = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
      credentials: true,
    },
  });
  if (env.SOCKET_IO_REDIS_ADAPTER_ENABLED) {
    const redisPublisher = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 2,
    });
    const redisSubscriber = redisPublisher.duplicate();
    redisPublisher.on("error", (error) => {
      logger.error({ error }, "Socket.IO Redis publisher error");
    });
    redisSubscriber.on("error", (error) => {
      logger.error({ error }, "Socket.IO Redis subscriber error");
    });
    io.adapter(createAdapter(redisPublisher, redisSubscriber));
    adapterClients.set(io, {
      publisher: redisPublisher,
      subscriber: redisSubscriber,
    });
  }

  io.use(async (socket, next) => {
    try {
      const auth = socketAuthSchema.parse(socket.handshake.auth);
      if (auth.token) {
        if (!isClerkConfigured || !env.CLERK_SECRET_KEY) {
          next(new Error("Clerk authentication is not configured"));
          return;
        }
        const result = await verifyToken(auth.token, {
          secretKey: env.CLERK_SECRET_KEY,
          authorizedParties: env.CLERK_AUTHORIZED_PARTIES
            .split(",")
            .map((party) => party.trim()),
        });
        const subject =
          result.data &&
          typeof result.data === "object" &&
          "sub" in result.data &&
          typeof result.data.sub === "string"
            ? result.data.sub
            : null;
        if (!subject) {
          next(new Error("Invalid or expired Clerk session token"));
          return;
        }
        socket.data.recipient = { userId: subject };
        const user = await User.findOne({ clerkId: subject, deletedAt: null })
          .select("role")
          .lean()
          .exec();
        socket.data.shopWorkspace =
          user?.role === "shop_staff" || user?.role === "admin";
      } else {
        socket.data.recipient = {
          sessionId: guestSessionService.verify(auth.guestSessionToken as string),
        };
        socket.data.shopWorkspace = false;
      }
      next();
    } catch {
      next(new Error("Socket authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const recipient = socket.data.recipient;
    if (recipient.userId) {
      void socket.join(publisher.userRoom(recipient.userId));
    }
    if (recipient.sessionId) {
      void socket.join(publisher.sessionRoom(recipient.sessionId));
    }
    if (socket.data.shopWorkspace) {
      void socket.join(publisher.shopWorkspaceRoom());
    }

    socket.emit("orders:connected", { connectedAt: new Date().toISOString() });
  });

  io.engine.on("connection_error", (error) => {
    logger.warn({ error }, "Socket.IO connection error");
  });

  publisher.attach(io);
  return io;
};

export const closeSocketServer = async (
  io: OrderSocketServer,
): Promise<void> => {
  await new Promise<void>((resolve) => io.close(() => resolve()));
  const clients = adapterClients.get(io);
  if (clients) {
    await Promise.all([clients.publisher.quit(), clients.subscriber.quit()]);
    adapterClients.delete(io);
  }
};
