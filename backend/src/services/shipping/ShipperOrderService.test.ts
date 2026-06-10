import { describe, expect, it, vi } from "vitest";
import { Order } from "../../models/shop/Order.js";
import { OrderStatusPublisher } from "../realtime/OrderStatusPublisher.js";
import { ShipperOrderService } from "./ShipperOrderService.js";

describe("ShipperOrderService", () => {
  it("scopes pickup updates to the assigned shipper", async () => {
    const order = {
      _id: "507f1f77bcf86cd799439011",
      orderNumber: "ORD-1",
      userId: "customer_1",
      status: "shipping",
    };
    const findOneAndUpdate = vi.fn().mockResolvedValue(order);
    const orderModel = { findOneAndUpdate } as unknown as typeof Order;
    const publish = vi.fn();
    const publisher = { publish } as unknown as OrderStatusPublisher;
    const service = new ShipperOrderService(orderModel, publisher);

    await service.updateStatus(String(order._id), "shipper_1", {
      status: "shipping",
    });

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: String(order._id),
        assignedShipperId: "shipper_1",
        status: { $in: ["ready_for_pickup", "delivery_failed"] },
      },
      expect.any(Object),
      { new: true, runValidators: true },
    );
    expect(publish).toHaveBeenCalledWith(
      { userId: "customer_1" },
      expect.objectContaining({ status: "shipping", reason: "picked_up" }),
    );
  });

  it("rejects an order not owned by the shipper or in the wrong state", async () => {
    const orderModel = {
      findOneAndUpdate: vi.fn().mockResolvedValue(null),
    } as unknown as typeof Order;
    const service = new ShipperOrderService(orderModel);

    await expect(
      service.updateStatus("507f1f77bcf86cd799439011", "shipper_1", {
        status: "delivered",
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "SHIPPER_ORDER_TRANSITION_DENIED",
    });
  });
});
