import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "@/lib/apiClient";
import {
  requestStaffOrderRefund,
  staffOrdersQueryOptions,
  updateStaffOrderStatus,
} from "@/features/shop-staff/queries/shopStaffQueries";

vi.mock("@/lib/apiClient", () => ({
  apiClient: { request: vi.fn() },
}));

const request = vi.mocked(apiClient.request);

describe("shop staff queries", () => {
  beforeEach(() => request.mockReset());

  it("loads the fulfillment queue", async () => {
    request.mockResolvedValue({ data: [], meta: null, error: null });

    await staffOrdersQueryOptions.queryFn?.({} as never);

    expect(request).toHaveBeenCalledWith("shop-staff/orders");
  });

  it("sends only an allowed shop status transition", async () => {
    request.mockResolvedValue({ data: { _id: "order-1" }, meta: null, error: null });

    await updateStaffOrderStatus({
      orderId: "507f1f77bcf86cd799439011",
      status: "processing",
    });

    expect(request).toHaveBeenCalledWith(
      "shop-staff/orders/507f1f77bcf86cd799439011/status",
      { method: "PATCH", json: { status: "processing" } },
    );
  });

  it("requires the refund reason in the request contract", async () => {
    request.mockResolvedValue({ data: { _id: "order-1" }, meta: null, error: null });

    await requestStaffOrderRefund({
      orderId: "507f1f77bcf86cd799439011",
      reason: "Customer requested cancellation",
    });

    expect(request).toHaveBeenCalledWith(
      "shop-staff/orders/507f1f77bcf86cd799439011/refund-request",
      {
        method: "POST",
        json: { reason: "Customer requested cancellation" },
      },
    );
  });
});
