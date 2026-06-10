import { Order } from "../../models/shop/Order.js";
import type { ShipperOrderStatusUpdate } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import {
  orderStatusPublisher as defaultOrderStatusPublisher,
  type OrderStatusPublisher,
} from "../realtime/OrderStatusPublisher.js";
import { orderEmailService } from "../notifications/OrderEmailService.js";

const requiredStatus = {
  shipping: ["ready_for_pickup", "delivery_failed"],
  delivered: ["shipping"],
  delivery_failed: ["shipping"],
} as const;

export class ShipperOrderService {
  public constructor(
    private readonly orderModel = Order,
    private readonly publisher: OrderStatusPublisher = defaultOrderStatusPublisher,
  ) {}

  /** Lists only orders assigned to the authenticated shipper. */
  public async list(shipperId: string) {
    return this.orderModel
      .find({
        assignedShipperId: shipperId,
        status: { $in: ["ready_for_pickup", "shipping", "delivery_failed"] },
      })
      .sort({ "fulfillment.assignedAt": 1 })
      .lean()
      .exec();
  }

  /** Updates an assigned delivery without allowing access to another shipper's order. */
  public async updateStatus(
    orderId: string,
    shipperId: string,
    input: ShipperOrderStatusUpdate,
  ) {
    const now = new Date();
    const order = await this.orderModel.findOneAndUpdate(
      {
        _id: orderId,
        assignedShipperId: shipperId,
        status: { $in: requiredStatus[input.status] },
      },
      {
        $set: {
          status: input.status,
          ...(input.status === "shipping" ? { "fulfillment.pickedUpAt": now } : {}),
          ...(input.status === "delivered" ? { "fulfillment.deliveredAt": now } : {}),
          ...(input.status === "delivery_failed"
            ? {
                "fulfillment.deliveryFailedAt": now,
                "fulfillment.deliveryFailureReason": input.note,
              }
            : {}),
        },
      },
      { new: true, runValidators: true },
    );
    if (!order) {
      throw new AppError(
        409,
        "SHIPPER_ORDER_TRANSITION_DENIED",
        "Order is not assigned to this shipper or cannot enter the requested status",
      );
    }

    this.publisher.publish(
      {
        ...(order.userId ? { userId: order.userId } : {}),
        ...(order.sessionId ? { sessionId: order.sessionId } : {}),
      },
      {
        orderId,
        orderNumber: order.orderNumber,
        status: input.status,
        reason:
          input.status === "shipping"
            ? "picked_up"
            : input.status === "delivered"
              ? "order_delivered"
              : "delivery_failed",
        occurredAt: now.toISOString(),
      },
    );
    orderEmailService.notifyAsync(
      order,
      input.status === "shipping"
        ? "picked_up"
        : input.status === "delivered"
          ? "order_delivered"
          : "delivery_failed",
    );
    return order;
  }
}
