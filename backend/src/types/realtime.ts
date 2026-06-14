export type OrderStatus =
  | "pending"
  | "paid"
  | "payment_review"
  | "refund_pending"
  | "processing"
  | "ready_for_pickup"
  | "shipping"
  | "delivered"
  | "delivery_failed"
  | "refund_requested"
  | "refunded"
  | "cancelled";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refund_pending"
  | "refunded";

export interface OrderStatusEvent {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  reason:
    | "payment_confirmed"
    | "payment_requires_review"
    | "refund_requested"
    | "refund_completed"
    | "refund_failed"
    | "checkout_expired"
    | "shop_confirmed"
    | "ready_for_pickup"
    | "shipper_assigned"
    | "picked_up"
    | "order_delivered"
    | "delivery_failed"
    | "refund_approved"
    | "refund_rejected";
  occurredAt: string;
}

export interface OrderStatusRecipient {
  userId?: string;
  sessionId?: string;
}

export interface ServerToClientEvents {
  "orders:connected": (event: { connectedAt: string }) => void;
  "order:status": (event: OrderStatusEvent) => void;
}

export type ClientToServerEvents = Record<string, never>;

export interface SocketData {
  recipient: OrderStatusRecipient;
  shopWorkspace: boolean;
}
