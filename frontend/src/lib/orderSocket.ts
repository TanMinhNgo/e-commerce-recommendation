import { io, type Socket } from "socket.io-client";
import type { OrderSocketServerEvents } from "../types/orderRealtime";

type OrderSocket = Socket<OrderSocketServerEvents, Record<string, never>>;

type OrderSocketAuth =
  | { token: string; guestSessionToken?: never }
  | { token?: never; guestSessionToken: string };

interface CreateOrderSocketOptions {
  apiUrl: string;
  auth: OrderSocketAuth;
}

/** Creates an owner-scoped order status connection with automatic reconnect. */
export const createOrderSocket = ({
  apiUrl,
  auth,
}: CreateOrderSocketOptions): OrderSocket =>
  io(apiUrl, {
    auth,
    autoConnect: true,
    reconnection: true,
  });
