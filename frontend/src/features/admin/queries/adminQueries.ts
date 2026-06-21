import { queryOptions } from "@tanstack/react-query";
import type { ApplicationRole } from "@/features/account/types";
import type { Order } from "@/features/orders/types";
import type {
  AdminOrderFilters,
  AdminPaymentReviewOrder,
  AdminUser,
  AdminUserFilters,
  PaginationMeta,
  PaymentReviewAction,
  RefundDecision,
} from "@/features/admin/types";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";

const addOptional = (
  params: URLSearchParams,
  key: string,
  value: string | undefined,
) => {
  if (value && value !== "all") {
    params.set(key, value);
  }
};

const buildOrderSearch = (filters: AdminOrderFilters): string => {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  addOptional(params, "search", filters.search?.trim());
  addOptional(params, "status", filters.status);
  return params.toString();
};

const buildUserSearch = (filters: AdminUserFilters): string => {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  addOptional(params, "search", filters.search?.trim());
  addOptional(params, "role", filters.role);
  return params.toString();
};

export const adminPaymentReviewsQueryOptions = queryOptions({
  queryKey: [...queryKeys.admin, "payment-reviews"],
  queryFn: async () =>
    (await apiClient.request<AdminPaymentReviewOrder[]>(
      "admin/orders/payment-review",
    )).data,
  staleTime: 15_000,
});

export const adminRefundRequestsQueryOptions = queryOptions({
  queryKey: [...queryKeys.admin, "refund-requests"],
  queryFn: async () =>
    (await apiClient.request<Order[]>("admin/orders/refund-requests")).data,
  staleTime: 15_000,
});

export const adminOrdersQueryOptions = (filters: AdminOrderFilters) =>
  queryOptions({
    queryKey: [...queryKeys.admin, "orders", filters],
    queryFn: async () =>
      await apiClient.request<Order[], PaginationMeta>(
        `admin/orders?${buildOrderSearch(filters)}`,
      ),
    staleTime: 15_000,
  });

export const adminUsersQueryOptions = (filters: AdminUserFilters) =>
  queryOptions({
    queryKey: [...queryKeys.admin, "users", filters],
    queryFn: async () =>
      await apiClient.request<AdminUser[], PaginationMeta>(
        `admin/users?${buildUserSearch(filters)}`,
      ),
    staleTime: 30_000,
  });

export const resolveAdminPaymentReview = async ({
  action,
  note,
  orderId,
}: {
  action: PaymentReviewAction;
  note: string;
  orderId: string;
}): Promise<unknown> =>
  (
    await apiClient.request(`admin/orders/${orderId}/payment-review/resolve`, {
      method: "POST",
      json: { action, note },
    })
  ).data;

export const resolveAdminRefundRequest = async ({
  decision,
  note,
  orderId,
}: {
  decision: RefundDecision;
  note: string;
  orderId: string;
}): Promise<Order> =>
  (
    await apiClient.request<Order>(
      `admin/orders/${orderId}/refund-request/resolve`,
      {
        method: "POST",
        json: { decision, note },
      },
    )
  ).data;

export const updateAdminUserRole = async ({
  clerkId,
  role,
}: {
  clerkId: string;
  role: ApplicationRole;
}): Promise<AdminUser> =>
  (
    await apiClient.request<AdminUser>(
      `admin/users/${encodeURIComponent(clerkId)}/role`,
      {
        method: "PATCH",
        json: { role },
      },
    )
  ).data;
