import { describe, expect, it, vi } from "vitest";
import { Order } from "../../models/shop/Order.js";
import { User } from "../../models/user/User.js";
import { OrderStatusPublisher } from "../realtime/OrderStatusPublisher.js";
import { ShopStaffOrderService } from "./ShopStaffOrderService.js";

describe("ShopStaffOrderService", () => {
  it("confirms only a paid order and emits the customer update", async () => {
    const order = {
      _id: "507f1f77bcf86cd799439011",
      orderNumber: "ORD-1",
      userId: "customer_1",
      status: "processing",
    };
    const findOneAndUpdate = vi.fn().mockResolvedValue(order);
    const orderModel = { findOneAndUpdate } as unknown as typeof Order;
    const publish = vi.fn();
    const publisher = { publish } as unknown as OrderStatusPublisher;
    const service = new ShopStaffOrderService(orderModel, User, publisher);

    await service.updateStatus(String(order._id), { status: "processing" });

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { _id: String(order._id), status: "paid" },
      expect.any(Object),
      { new: true, runValidators: true },
    );
    expect(publish).toHaveBeenCalledWith(
      { userId: "customer_1" },
      expect.objectContaining({ status: "processing", reason: "shop_confirmed" }),
    );
  });

  it("assigns only a synchronized shipper to an order ready for pickup", async () => {
    const userModel = {
      exists: vi.fn().mockResolvedValue({ _id: "shipper-user" }),
    } as unknown as typeof User;
    const orderModel = {
      findOneAndUpdate: vi.fn().mockResolvedValue({
        _id: "507f1f77bcf86cd799439011",
        orderNumber: "ORD-1",
        status: "ready_for_pickup",
      }),
    } as unknown as typeof Order;
    const service = new ShopStaffOrderService(
      orderModel,
      userModel,
      new OrderStatusPublisher(),
    );

    await service.assignShipper("507f1f77bcf86cd799439011", {
      shipperId: "shipper_1",
    });

    expect(userModel.exists).toHaveBeenCalledWith({
      clerkId: "shipper_1",
      role: "shipper",
      deletedAt: null,
    });
    expect(orderModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: "507f1f77bcf86cd799439011", status: "ready_for_pickup" },
      expect.objectContaining({
        $set: expect.objectContaining({ assignedShipperId: "shipper_1" }),
      }),
      { new: true, runValidators: true },
    );
  });
});
