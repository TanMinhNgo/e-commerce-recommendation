import { Order } from "../../models/shop/Order.js";
import { User } from "../../models/user/User.js";
import type {
  RefundRequest,
  ShipperAssignment,
  ShopOrderStatusUpdate,
} from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import {
  orderStatusPublisher as defaultOrderStatusPublisher,
  type OrderStatusPublisher,
} from "../realtime/OrderStatusPublisher.js";
import { orderEmailService } from "../notifications/OrderEmailService.js";

const requiredStatus = {
  processing: "paid",
  ready_for_pickup: "processing",
} as const;

export class ShopStaffOrderService {
  public constructor(
    private readonly orderModel = Order,
    private readonly userModel = User,
    private readonly publisher: OrderStatusPublisher = defaultOrderStatusPublisher,
  ) {}

  /** Lists active orders for shop fulfillment operations. */
  public async list() {
    return this.orderModel
      .find({
        status: {
          $in: ["paid", "processing", "ready_for_pickup", "shipping", "delivery_failed"],
        },
      })
      .sort({ createdAt: 1 })
      .lean()
      .exec();
  }

  /** Advances an order through the shop-owned preparation stages. */
  public async updateStatus(orderId: string, input: ShopOrderStatusUpdate) {
    const currentStatus = requiredStatus[input.status];
    const now = new Date();
    const order = await this.orderModel.findOneAndUpdate(
      { _id: orderId, status: currentStatus },
      {
        $set: {
          status: input.status,
          ...(input.status === "processing"
            ? { "fulfillment.confirmedAt": now }
            : { "fulfillment.readyForPickupAt": now }),
        },
      },
      { new: true, runValidators: true },
    );
    if (!order) {
      throw new AppError(
        409,
        "INVALID_ORDER_STATUS_TRANSITION",
        `Order must be ${currentStatus} before it can become ${input.status}`,
      );
    }
    this.publish(order, input.status === "processing" ? "shop_confirmed" : "ready_for_pickup");
    orderEmailService.notifyAsync(
      order,
      input.status === "processing" ? "shop_confirmed" : "ready_for_pickup",
    );
    return order;
  }

  /** Assigns a synchronized shipper to an order ready for pickup. */
  public async assignShipper(orderId: string, input: ShipperAssignment) {
    const shipper = await this.userModel.exists({
      clerkId: input.shipperId,
      role: "shipper",
      deletedAt: null,
    });
    if (!shipper) {
      throw new AppError(404, "SHIPPER_NOT_FOUND", "Active shipper not found");
    }
    const order = await this.orderModel.findOneAndUpdate(
      { _id: orderId, status: "ready_for_pickup" },
      {
        $set: {
          assignedShipperId: input.shipperId,
          "fulfillment.assignedAt": new Date(),
        },
      },
      { new: true, runValidators: true },
    );
    if (!order) {
      throw new AppError(
        409,
        "ORDER_NOT_READY_FOR_ASSIGNMENT",
        "Order must be ready_for_pickup before assigning a shipper",
      );
    }
    this.publish(order, "shipper_assigned");
    orderEmailService.notifyAsync(order, "shipper_assigned");
    this.publisher.publish(
      { userId: input.shipperId },
      {
        orderId,
        orderNumber: order.orderNumber,
        status: "ready_for_pickup",
        reason: "shipper_assigned",
        occurredAt: new Date().toISOString(),
      },
    );
    return order;
  }

  /** Sends a paid fulfillment order to the admin refund approval queue. */
  public async requestRefund(orderId: string, staffId: string, input: RefundRequest) {
    const order = await this.orderModel.findOneAndUpdate(
      { _id: orderId, status: { $in: ["paid", "processing", "ready_for_pickup"] } },
      [
        {
          $set: {
            refundRequest: {
              requestedBy: staffId,
              reason: input.reason,
              previousStatus: "$status",
              requestedAt: new Date(),
            },
            status: "refund_requested",
          },
        },
      ],
      { new: true, runValidators: true },
    );
    if (!order) {
      throw new AppError(
        409,
        "REFUND_REQUEST_NOT_ALLOWED",
        "Only paid or unshipped fulfillment orders can request a refund",
      );
    }
    this.publish(order, "refund_requested");
    orderEmailService.notifyAsync(order, "refund_requested");
    return order;
  }

  private publish(
    order: InstanceType<typeof Order>,
    reason: "shop_confirmed" | "ready_for_pickup" | "shipper_assigned" | "refund_requested",
  ): void {
    this.publisher.publish(
      {
        ...(order.userId ? { userId: order.userId } : {}),
        ...(order.sessionId ? { sessionId: order.sessionId } : {}),
      },
      {
        orderId: String(order._id),
        orderNumber: order.orderNumber,
        status: order.status,
        reason,
        occurredAt: new Date().toISOString(),
      },
    );
  }
}
