import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import type { Order } from "@/features/orders/types";

export const ordersQueryOptions = queryOptions({
  queryKey: queryKeys.orders,
  queryFn: async () => (await apiClient.request<Order[]>("orders")).data,
  staleTime: 30_000,
});

export const orderDetailQueryOptions = (orderId: string) =>
  queryOptions({
    queryKey: [...queryKeys.orders, "detail", orderId],
    queryFn: async () =>
      (await apiClient.request<Order>(`orders/${orderId}`)).data,
    staleTime: 15_000,
  });
