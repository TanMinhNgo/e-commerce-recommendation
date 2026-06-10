import mongoose from "mongoose";
import { getStripe } from "../../lib/stripe.js";
import { logger } from "../../lib/logger.js";
import { Coupon } from "../../models/shop/Coupon.js";
import { Order } from "../../models/shop/Order.js";
import { Payment } from "../../models/shop/Payment.js";
import { Product } from "../../models/shop/Product.js";
import type {
  OrderStatusEvent,
  OrderStatusRecipient,
} from "../../types/realtime.js";
import {
  orderStatusPublisher as defaultOrderStatusPublisher,
  type OrderStatusPublisher,
} from "../realtime/OrderStatusPublisher.js";
import { InventoryService } from "./InventoryService.js";
import { orderEmailService } from "../notifications/OrderEmailService.js";

export class InventoryReservationService {
  public constructor(
    private readonly orderModel = Order,
    private readonly paymentModel = Payment,
    private readonly productModel = Product,
    private readonly couponModel = Coupon,
    private readonly orderStatusPublisher: OrderStatusPublisher = defaultOrderStatusPublisher,
    private readonly inventoryService = new InventoryService(productModel),
  ) {}

  /** Releases one pending order and restores its stock and coupon reservation atomically. */
  public async release(orderId: string, processedEventId?: string): Promise<boolean> {
    const session = await mongoose.startSession();
    let released = false;
    let statusUpdate:
      | { recipient: OrderStatusRecipient; event: OrderStatusEvent }
      | undefined;
    let emailOrder: InstanceType<typeof Order> | undefined;
    try {
      await session.withTransaction(async () => {
        const order = await this.orderModel.findOneAndUpdate(
          { _id: orderId, status: "pending" },
          { $set: { status: "cancelled" }, $unset: { reservationExpiresAt: 1 } },
          { new: true, session },
        );
        if (!order) {
          return;
        }
        for (const item of order.items) {
          await this.inventoryService.release(
            {
              productId: String(item.productId),
              ...(item.variantId ? { variantId: String(item.variantId) } : {}),
              quantity: item.quantity,
            },
            session,
          );
        }
        if (order.couponCode) {
          await this.couponModel.updateOne(
            { code: order.couponCode, usedCount: { $gt: 0 } },
            { $inc: { usedCount: -1 } },
            { session },
          );
        }
        await this.paymentModel.updateOne(
          { orderId, status: "pending" },
          {
            $set: { status: "failed" },
            ...(processedEventId ? { $addToSet: { processedEventIds: processedEventId } } : {}),
          },
          { session },
        );
        released = true;
        statusUpdate = {
          recipient: {
            ...(order.userId ? { userId: order.userId } : {}),
            ...(order.sessionId ? { sessionId: order.sessionId } : {}),
          },
          event: {
            orderId,
            orderNumber: order.orderNumber,
            status: "cancelled",
            paymentStatus: "failed",
            reason: "checkout_expired",
            occurredAt: new Date().toISOString(),
          },
        };
        emailOrder = order;
      });
      if (statusUpdate) {
        this.orderStatusPublisher.publish(statusUpdate.recipient, statusUpdate.event);
      }
      if (emailOrder) {
        orderEmailService.notifyAsync(emailOrder, "checkout_expired");
      }
      return released;
    } finally {
      await session.endSession();
    }
  }

  /** Finds expired reservations and releases only those Stripe can no longer charge. */
  public async releaseExpired(limit = 100): Promise<number> {
    const orders = await this.orderModel
      .find({
        status: "pending",
        reservationExpiresAt: { $lte: new Date() },
      })
      .select("_id")
      .limit(limit)
      .lean()
      .exec();

    let released = 0;
    for (const order of orders) {
      if (await this.canRelease(String(order._id))) {
        released += (await this.release(String(order._id))) ? 1 : 0;
      }
    }
    return released;
  }

  private async canRelease(orderId: string): Promise<boolean> {
    const payment = await this.paymentModel.findOne({ orderId }).lean().exec();
    if (!payment) {
      return true;
    }
    if (payment.status === "paid" || payment.status === "refunded") {
      return false;
    }
    if (payment.status === "failed" || !payment.checkoutSessionId) {
      return true;
    }

    try {
      const stripe = getStripe();
      const checkout = await stripe.checkout.sessions.retrieve(payment.checkoutSessionId);
      if (checkout.payment_status === "paid" || checkout.status === "complete") {
        return false;
      }
      if (checkout.status === "open") {
        await stripe.checkout.sessions.expire(checkout.id);
      }
      return true;
    } catch (error) {
      logger.error({ error, orderId }, "Could not verify expired Stripe reservation");
      return false;
    }
  }
}
