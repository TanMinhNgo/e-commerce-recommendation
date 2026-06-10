import type { Server } from "socket.io";
import type {
  ClientToServerEvents,
  OrderStatusEvent,
  OrderStatusRecipient,
  ServerToClientEvents,
  SocketData,
} from "../../types/realtime.js";
import { env } from "../../config/env.js";
import { enqueueOrderEvent } from "../../jobs/orderEventQueue.js";
import { logger } from "../../lib/logger.js";

type OrderSocketServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export class OrderStatusPublisher {
  private io: OrderSocketServer | null = null;

  /** Attaches the Socket.IO transport after the HTTP server is created. */
  public attach(io: OrderSocketServer): void {
    this.io = io;
  }

  /** Publishes an order status only to rooms owned by the order recipient. */
  public publish(recipient: OrderStatusRecipient, event: OrderStatusEvent): void {
    if (env.ORDER_EVENT_QUEUE_ENABLED) {
      void enqueueOrderEvent({ recipient, event }).catch((error) => {
        logger.error({ error, orderId: event.orderId }, "Could not enqueue order event");
      });
      return;
    }
    this.publishDirect(recipient, event);
  }

  public publishDirect(
    recipient: OrderStatusRecipient,
    event: OrderStatusEvent,
  ): void {
    if (!this.io) {
      return;
    }
    if (recipient.userId) {
      this.io.to(this.userRoom(recipient.userId)).emit("order:status", event);
    }
    if (recipient.sessionId) {
      this.io.to(this.sessionRoom(recipient.sessionId)).emit("order:status", event);
    }
  }

  public userRoom(userId: string): string {
    return `orders:user:${userId}`;
  }

  public sessionRoom(sessionId: string): string {
    return `orders:session:${sessionId}`;
  }
}

export const orderStatusPublisher = new OrderStatusPublisher();
