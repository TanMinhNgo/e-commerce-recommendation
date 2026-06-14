import type { QueryClient } from "@tanstack/react-query";
import type { Order } from "@/features/orders/types";
import { queryKeys } from "@/lib/queryKeys";
import type { OrderStatusEvent } from "@/types/orderRealtime";

export const applyOrderStatusEvent = (
  queryClient: QueryClient,
  event: OrderStatusEvent,
): void => {
  const patch = (order: Order): Order => ({
    ...order,
    status: event.status,
    paymentStatus: event.paymentStatus ?? order.paymentStatus,
    updatedAt: event.occurredAt,
  });

  queryClient.setQueryData<Order[]>(
    queryKeys.orders,
    (orders) =>
      orders?.map((order) =>
        order._id === event.orderId ? patch(order) : order,
      ),
  );
  queryClient.setQueryData<Order>(
    [...queryKeys.orders, "detail", event.orderId],
    (order) => (order ? patch(order) : order),
  );
};
