import mongoose from "mongoose";
import type Stripe from "stripe";
import { env } from "../../config/env.js";
import { getStripe } from "../../lib/stripe.js";
import { stripeWebhooksTotal } from "../../lib/metrics.js";
import { Order } from "../../models/shop/Order.js";
import { Payment } from "../../models/shop/Payment.js";
import { AppError } from "../../utils/AppError.js";
import type { EventService } from "../recommendations/EventService.js";
import { InventoryReservationService } from "../shop/InventoryReservationService.js";
import type {
  OrderStatusEvent,
  OrderStatusRecipient,
} from "../../types/realtime.js";
import {
  orderStatusPublisher as defaultOrderStatusPublisher,
  type OrderStatusPublisher,
} from "../realtime/OrderStatusPublisher.js";
import { orderEmailService } from "../notifications/OrderEmailService.js";

export class PaymentService {
  public constructor(
    private readonly eventService: EventService,
    private readonly reservationService: InventoryReservationService,
    private readonly orderModel = Order,
    private readonly paymentModel = Payment,
    private readonly orderStatusPublisher: OrderStatusPublisher = defaultOrderStatusPublisher,
  ) {}

  /** Verifies and processes a Stripe webhook using the untouched request body. */
  public async handleWebhook(rawBody: Buffer, signature: string | undefined): Promise<void> {
    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw new AppError(503, "STRIPE_WEBHOOK_NOT_CONFIGURED", "Stripe webhook is not configured");
    }
    if (!signature) {
      throw new AppError(400, "STRIPE_SIGNATURE_MISSING", "Stripe-Signature header is required");
    }

    let event: Stripe.Event;
    try {
      event = getStripe().webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch {
      stripeWebhooksTotal.inc({ event_type: "signature_invalid", result: "failed" });
      throw new AppError(400, "STRIPE_SIGNATURE_INVALID", "Invalid Stripe webhook signature");
    }

    try {
      if (event.type === "checkout.session.completed") {
        await this.markPaid(event);
        stripeWebhooksTotal.inc({ event_type: event.type, result: "processed" });
      } else if (event.type === "checkout.session.expired") {
        await this.expireCheckout(event);
        stripeWebhooksTotal.inc({ event_type: event.type, result: "processed" });
      } else if (
        event.type === "refund.created" ||
        event.type === "refund.updated" ||
        event.type === "refund.failed"
      ) {
        await this.handleRefund(event);
        stripeWebhooksTotal.inc({ event_type: event.type, result: "processed" });
      } else {
        stripeWebhooksTotal.inc({ event_type: event.type, result: "ignored" });
      }
    } catch (error) {
      stripeWebhooksTotal.inc({ event_type: event.type, result: "failed" });
      throw error;
    }
  }

  private async markPaid(event: Stripe.CheckoutSessionCompletedEvent): Promise<void> {
    const checkout = event.data.object;
    const orderId = checkout.metadata?.orderId;
    if (!orderId) {
      throw new AppError(400, "STRIPE_ORDER_ID_MISSING", "Stripe event has no orderId metadata");
    }

    const session = await mongoose.startSession();
    let purchasedItems: Array<{ productId: string; quantity: number }> = [];
    let identity: { userId?: string; sessionId?: string } = {};
    let statusUpdate:
      | { recipient: OrderStatusRecipient; event: OrderStatusEvent }
      | undefined;
    let emailOrder: InstanceType<typeof Order> | undefined;
    let emailReason: "payment_confirmed" | "payment_requires_review" | undefined;

    try {
      await session.withTransaction(async () => {
        const payment = await this.paymentModel.findOne({ orderId }).session(session);
        if (!payment || payment.processedEventIds.includes(event.id)) {
          return;
        }
        if (payment.status === "refund_pending" || payment.status === "refunded") {
          payment.processedEventIds.push(event.id);
          await payment.save({ session });
          return;
        }
        if (checkout.payment_status !== "paid") {
          return;
        }
        if (checkout.amount_total !== payment.amount) {
          throw new AppError(
            409,
            "PAYMENT_AMOUNT_MISMATCH",
            "Stripe payment amount does not match the order total",
          );
        }

        const order = await this.orderModel.findById(orderId).session(session);
        if (!order) {
          throw new AppError(404, "ORDER_NOT_FOUND", "Stripe payment order was not found");
        }

        payment.status = "paid";
        payment.checkoutSessionId = checkout.id;
        if (typeof checkout.payment_intent === "string") {
          payment.paymentIntentId = checkout.payment_intent;
        }
        payment.paidAt = new Date();
        payment.processedEventIds.push(event.id);
        await payment.save({ session });

        if (order.status === "pending") {
          order.status = "paid";
          order.reservationExpiresAt = null;
          await order.save({ session });
          purchasedItems = order.items.map((item) => ({
            productId: String(item.productId),
            quantity: item.quantity,
          }));
          identity = {
            ...(order.userId ? { userId: order.userId } : {}),
            ...(order.sessionId ? { sessionId: order.sessionId } : {}),
          };
          statusUpdate = {
            recipient: identity,
            event: {
              orderId,
              orderNumber: order.orderNumber,
              status: "paid",
              paymentStatus: "paid",
              reason: "payment_confirmed",
              occurredAt: new Date().toISOString(),
            },
          };
          emailOrder = order;
          emailReason = "payment_confirmed";
        } else if (order.status === "cancelled") {
          order.status = "payment_review";
          order.paymentReview = { enteredAt: new Date() };
          await order.save({ session });
          statusUpdate = {
            recipient: {
              ...(order.userId ? { userId: order.userId } : {}),
              ...(order.sessionId ? { sessionId: order.sessionId } : {}),
            },
            event: {
              orderId,
              orderNumber: order.orderNumber,
              status: "payment_review",
              paymentStatus: "paid",
              reason: "payment_requires_review",
              occurredAt: new Date().toISOString(),
            },
          };
          emailOrder = order;
          emailReason = "payment_requires_review";
        }
      });
    } finally {
      await session.endSession();
    }

    if (statusUpdate) {
      this.orderStatusPublisher.publish(statusUpdate.recipient, statusUpdate.event);
    }
    if (emailOrder && emailReason) {
      orderEmailService.notifyAsync(emailOrder, emailReason);
    }

    for (const item of purchasedItems) {
      this.eventService.ingestAsync(
        {
          ...identity,
          type: "purchase",
          productId: item.productId,
          metadata: { orderId, quantity: item.quantity },
        },
        () => undefined,
      );
    }
  }

  private async expireCheckout(event: Stripe.CheckoutSessionExpiredEvent): Promise<void> {
    const checkout = event.data.object;
    const orderId = checkout.metadata?.orderId;
    if (!orderId) {
      return;
    }

    await this.reservationService.release(orderId, event.id);
  }

  private async handleRefund(
    event:
      | Stripe.RefundCreatedEvent
      | Stripe.RefundUpdatedEvent
      | Stripe.RefundFailedEvent,
  ): Promise<void> {
    const refund = event.data.object;
    const orderId = refund.metadata?.orderId;
    const paymentIntentId =
      typeof refund.payment_intent === "string"
        ? refund.payment_intent
        : refund.payment_intent?.id;
    if (!orderId && !paymentIntentId) {
      return;
    }

    const session = await mongoose.startSession();
    let statusUpdate:
      | { recipient: OrderStatusRecipient; event: OrderStatusEvent }
      | undefined;
    let emailOrder: InstanceType<typeof Order> | undefined;
    let emailReason:
      | "refund_completed"
      | "refund_failed"
      | "refund_requested"
      | undefined;
    try {
      await session.withTransaction(async () => {
        const payment = orderId
          ? await this.paymentModel.findOne({ orderId }).session(session)
          : await this.paymentModel.findOne({
            paymentIntentId: paymentIntentId as string,
          }).session(session);
        if (!payment || payment.processedEventIds.includes(event.id)) {
          return;
        }
        const order = await this.orderModel.findById(payment.orderId).session(session);
        if (!order) {
          throw new AppError(404, "ORDER_NOT_FOUND", "Refund order was not found");
        }

        payment.refundId = refund.id;
        payment.processedEventIds.push(event.id);
        if (refund.status === "succeeded") {
          const now = new Date();
          payment.status = "refunded";
          payment.refundedAt = now;
          payment.refundFailureReason = null;
          order.status = "refunded";
          order.paymentReview = {
            ...order.paymentReview,
            decision: order.paymentReview?.decision ?? "refund",
            decidedAt: order.paymentReview?.decidedAt ?? now,
            resolvedAt: now,
          };
          statusUpdate = {
            recipient: {
              ...(order.userId ? { userId: order.userId } : {}),
              ...(order.sessionId ? { sessionId: order.sessionId } : {}),
            },
            event: {
              orderId: String(order._id),
              orderNumber: order.orderNumber,
              status: "refunded",
              paymentStatus: "refunded",
              reason: "refund_completed",
              occurredAt: now.toISOString(),
            },
          };
          emailReason = "refund_completed";
        } else if (refund.status === "failed" || refund.status === "canceled") {
          payment.status = "paid";
          payment.refundFailureReason = refund.failure_reason ?? refund.status;
          order.status = "payment_review";
          statusUpdate = {
            recipient: {
              ...(order.userId ? { userId: order.userId } : {}),
              ...(order.sessionId ? { sessionId: order.sessionId } : {}),
            },
            event: {
              orderId: String(order._id),
              orderNumber: order.orderNumber,
              status: "payment_review",
              paymentStatus: "paid",
              reason: "refund_failed",
              occurredAt: new Date().toISOString(),
            },
          };
          emailReason = "refund_failed";
        } else {
          payment.status = "refund_pending";
          order.status = "refund_pending";
          statusUpdate = {
            recipient: {
              ...(order.userId ? { userId: order.userId } : {}),
              ...(order.sessionId ? { sessionId: order.sessionId } : {}),
            },
            event: {
              orderId: String(order._id),
              orderNumber: order.orderNumber,
              status: "refund_pending",
              paymentStatus: "refund_pending",
              reason: "refund_requested",
              occurredAt: new Date().toISOString(),
            },
          };
          emailReason = "refund_requested";
        }

        await Promise.all([
          payment.save({ session }),
          order.save({ session }),
        ]);
        emailOrder = order;
      });
    } finally {
      await session.endSession();
    }
    if (statusUpdate) {
      this.orderStatusPublisher.publish(statusUpdate.recipient, statusUpdate.event);
    }
    if (emailOrder && emailReason) {
      orderEmailService.notifyAsync(emailOrder, emailReason);
    }
  }
}
