import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "@/lib/apiClient";
import {
  adminOrdersQueryOptions,
  adminPaymentReviewsQueryOptions,
  adminUsersQueryOptions,
  resolveAdminPaymentReview,
  resolveAdminRefundRequest,
  updateAdminUserRole,
} from "@/features/admin/queries/adminQueries";

vi.mock("@/lib/apiClient", () => ({
  apiClient: { request: vi.fn() },
}));

const request = vi.mocked(apiClient.request);

describe("admin queries", () => {
  beforeEach(() => request.mockReset());

  it("loads payment review queue from the admin endpoint", async () => {
    request.mockResolvedValue({ data: [], meta: null, error: null });

    await adminPaymentReviewsQueryOptions.queryFn?.({} as never);

    expect(request).toHaveBeenCalledWith("admin/orders/payment-review");
  });

  it("serializes admin order filters without sending all as a status", async () => {
    request.mockResolvedValue({
      data: [],
      meta: null,
      error: null,
    });

    await adminOrdersQueryOptions({
      limit: 10,
      page: 1,
      search: "ORD-1",
      status: "all",
    }).queryFn?.({} as never);

    expect(request).toHaveBeenCalledWith("admin/orders?page=1&limit=10&search=ORD-1");
  });

  it("resolves payment reviews with the required note contract", async () => {
    request.mockResolvedValue({ data: {}, meta: null, error: null });

    await resolveAdminPaymentReview({
      action: "refund",
      note: "Payment captured after cancellation",
      orderId: "507f1f77bcf86cd799439011",
    });

    expect(request).toHaveBeenCalledWith(
      "admin/orders/507f1f77bcf86cd799439011/payment-review/resolve",
      {
        method: "POST",
        json: {
          action: "refund",
          note: "Payment captured after cancellation",
        },
      },
    );
  });

  it("resolves shop refund requests with approve or reject decisions", async () => {
    request.mockResolvedValue({ data: { _id: "order-1" }, meta: null, error: null });

    await resolveAdminRefundRequest({
      decision: "approve",
      note: "Customer support approved",
      orderId: "507f1f77bcf86cd799439011",
    });

    expect(request).toHaveBeenCalledWith(
      "admin/orders/507f1f77bcf86cd799439011/refund-request/resolve",
      {
        method: "POST",
        json: {
          decision: "approve",
          note: "Customer support approved",
        },
      },
    );
  });

  it("loads and updates admin users through the role-management contract", async () => {
    request.mockResolvedValue({
      data: [],
      meta: null,
      error: null,
    });

    await adminUsersQueryOptions({
      limit: 10,
      page: 1,
      role: "shop_staff",
      search: "ops@example.com",
    }).queryFn?.({} as never);

    expect(request).toHaveBeenCalledWith(
      "admin/users?page=1&limit=10&search=ops%40example.com&role=shop_staff",
    );

    request.mockResolvedValueOnce({
      data: { clerkId: "user_1", role: "admin" },
      meta: null,
      error: null,
    });

    await updateAdminUserRole({ clerkId: "user_1", role: "admin" });

    expect(request).toHaveBeenLastCalledWith("admin/users/user_1/role", {
      method: "PATCH",
      json: { role: "admin" },
    });
  });
});
