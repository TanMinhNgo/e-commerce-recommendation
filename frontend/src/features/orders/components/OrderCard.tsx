import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { Order } from "@/features/orders/types";
import { OrderStatusBadge } from "@/features/orders/components/OrderStatusBadge";
import { formatPrice } from "@/utils/formatPrice";

export const OrderCard = ({ order }: { order: Order }) => (
  <article className="border-b py-7 first:pt-0 last:border-b-0">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="font-heading text-xl font-medium">{order.orderNumber}</p>
        <p className="mt-1 text-sm text-zinc-500">
          {new Intl.DateTimeFormat("vi-VN", {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(order.createdAt))}
        </p>
      </div>
      <OrderStatusBadge status={order.status} />
    </div>
    <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
      <div>
        <p className="text-sm text-zinc-500">{order.items.length} dòng sản phẩm</p>
        <p className="mt-1 text-lg font-medium">
          {formatPrice(order.total, "en-US", order.currency.toUpperCase())}
        </p>
      </div>
      <Link
        className="inline-flex min-h-11 items-center gap-2 font-medium hover:underline"
        to={`/orders/${order._id}`}
      >
        Xem chi tiết
        <ArrowRightIcon className="size-4" />
      </Link>
    </div>
  </article>
);
