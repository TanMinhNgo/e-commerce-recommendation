import type { OrderStatus } from "@/types/orderRealtime";
import { getOrderStatusContent } from "@/features/orders/utils/orderStatus";
import { cn } from "@/utils/cn";

const exceptional: OrderStatus[] = [
  "cancelled",
  "delivery_failed",
  "payment_review",
  "refund_pending",
  "refund_requested",
  "refunded",
];

export const OrderStatusBadge = ({ status }: { status: OrderStatus }) => (
  <span
    className={cn(
      "inline-flex min-h-8 items-center rounded-full px-3 text-xs font-medium",
      exceptional.includes(status)
        ? "bg-amber-100 text-amber-900"
        : status === "delivered"
          ? "bg-emerald-100 text-emerald-900"
          : "bg-zinc-100 text-zinc-800",
    )}
  >
    {getOrderStatusContent(status).label}
  </span>
);
