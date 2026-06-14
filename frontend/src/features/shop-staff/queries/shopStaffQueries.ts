import { queryOptions } from "@tanstack/react-query";
import type { Category } from "@/features/products/types";
import type {
  ProductInput,
  StaffOrder,
  StaffProduct,
  VoucherInput,
} from "@/features/shop-staff/types";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";

export const staffOrdersQueryOptions = queryOptions({
  queryKey: [...queryKeys.shopStaff, "orders"],
  queryFn: async () =>
    (await apiClient.request<StaffOrder[]>("shop-staff/orders")).data,
  staleTime: 15_000,
});

export const updateStaffOrderStatus = async ({
  orderId,
  status,
}: {
  orderId: string;
  status: "processing" | "ready_for_pickup";
}): Promise<StaffOrder> =>
  (
    await apiClient.request<StaffOrder>(
      `shop-staff/orders/${orderId}/status`,
      { method: "PATCH", json: { status } },
    )
  ).data;

export const assignStaffOrderShipper = async ({
  orderId,
  shipperId,
}: {
  orderId: string;
  shipperId: string;
}): Promise<StaffOrder> =>
  (
    await apiClient.request<StaffOrder>(
      `shop-staff/orders/${orderId}/shipper`,
      { method: "PATCH", json: { shipperId } },
    )
  ).data;

export const requestStaffOrderRefund = async ({
  orderId,
  reason,
}: {
  orderId: string;
  reason: string;
}): Promise<StaffOrder> =>
  (
    await apiClient.request<StaffOrder>(
      `shop-staff/orders/${orderId}/refund-request`,
      { method: "POST", json: { reason } },
    )
  ).data;

export const createStaffProduct = async (
  input: ProductInput,
): Promise<StaffProduct> =>
  (
    await apiClient.request<StaffProduct>("shop-staff/products", {
      method: "POST",
      json: input,
    })
  ).data;

export const updateStaffProduct = async ({
  productId,
  input,
}: {
  productId: string;
  input: ProductInput;
}): Promise<StaffProduct> =>
  (
    await apiClient.request<StaffProduct>(`shop-staff/products/${productId}`, {
      method: "PATCH",
      json: input,
    })
  ).data;

export const uploadStaffProductImage = async ({
  productId,
  file,
}: {
  productId: string;
  file: File;
}): Promise<StaffProduct> => {
  const body = new FormData();
  body.set("image", file);
  return (
    await apiClient.request<StaffProduct>(
      `shop-staff/products/${productId}/images`,
      { method: "POST", body },
    )
  ).data;
};

export const removeStaffProductImage = async ({
  productId,
  fileId,
}: {
  productId: string;
  fileId: string;
}): Promise<StaffProduct> =>
  (
    await apiClient.request<StaffProduct>(
      `shop-staff/products/${productId}/images/${encodeURIComponent(fileId)}`,
      { method: "DELETE" },
    )
  ).data;

export const createStaffCategory = async (input: {
  name: string;
  slug?: string;
  parentId?: string | null;
}): Promise<Category> =>
  (
    await apiClient.request<Category>("shop-staff/categories", {
      method: "POST",
      json: input,
    })
  ).data;

export const createStaffVoucher = async (
  input: VoucherInput,
): Promise<unknown> =>
  (
    await apiClient.request("shop-staff/vouchers", {
      method: "POST",
      json: input,
    })
  ).data;
