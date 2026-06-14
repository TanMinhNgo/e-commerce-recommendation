import mongoose from "mongoose";
import type { QueryFilter } from "mongoose";
import type Stripe from "stripe";
import { getStripe } from "../../lib/stripe.js";
import { Order } from "../../models/shop/Order.js";
import { Payment } from "../../models/shop/Payment.js";
import { Product } from "../../models/shop/Product.js";
import { Coupon } from "../../models/shop/Coupon.js";
import type {
  PaymentReviewResolution,
  RefundDecision,
} from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import type { EventService } from "../recommendations/EventService.js";
import type {
  OrderStatusEvent,
  OrderStatusRecipient,
} from "../../types/realtime.js";
import {
  orderStatusPublisher as defaultOrderStatusPublisher,
  type OrderStatusPublisher,
} from "../realtime/OrderStatusPublisher.js";
import { InventoryService } from "../shop/InventoryService.js";
import { orderEmailService } from "../notifications/OrderEmailService.js";

type ResolutionResult = {
  orderId: string;
  status: string;
  paymentStatus: string;
  refundId?: string;
};

interface AdminOrderListQuery {
  page: number;
  limit: number;
  search?: string | undefined;
  status?: string | undefined;
  assignedShipperId?: string | undefined;
}

export class AdminOrderService {
  public constructor(
    private readonly eventService: EventService,
    private readonly orderModel = Order,
    private readonly paymentModel = Payment,
    private readonly productModel = Product,
    private readonly couponModel = Coupon,
    private readonly stripeFactory: () => Stripe = getStripe,
    private readonly orderStatusPublisher: OrderStatusPublisher = defaultOrderStatusPublisher,
    private readonly inventoryService = new InventoryService(productModel),
  ) {}

  /** Lists all orders with practical admin search, status, and shipper filters. */
  public async list(query: AdminOrderListQuery) {
    const filter: QueryFilter<unknown> = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.assignedShipperId
        ? { assignedShipperId: query.assignedShipperId }
        : {}),
      ...(query.search
        ? {
            $or: [
              { orderNumber: { $regex: query.search, $options: "i" } },
              { email: { $regex: query.search, $options: "i" } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.orderModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean()
        .exec(),
      this.orderModel.countDocuments(filter).exec(),
    ]);
    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  /** Lists orders that need a manual payment decision or refund follow-up. */
  public async listPaymentReviews() {
    const orders = await this.orderModel
      .find({ status: { $in: ["payment_review", "refund_pending"] } })
      .sort({ updatedAt: 1 })
      .lean()
      .exec();
    const payments = await this.paymentModel
      .find({ orderId: { $in: orders.map((order) => order._id) } })
      .lean()
      .exec();
    const paymentsByOrder = new Map(
      payments.map((payment) => [String(payment.orderId), payment]),
    );

    return orders.map((order) => ({
      ...order,
      payment: paymentsByOrder.get(String(order._id)) ?? null,
    }));
  }

  /** Resolves a paid order that was cancelled before Stripe confirmed payment. */
  public async resolvePaymentReview(
    orderId: string,
    input: PaymentReviewResolution,
  ): Promise<ResolutionResult> {
    return input.action === "fulfill"
      ? this.fulfill(orderId, input.note)
      : this.requestRefund(orderId, input.note);
  }

  /** Lists refund requests awaiting an admin decision. */
  public async listRefundRequests() {
    return this.orderModel
      .find({ status: "refund_requested" })
      .sort({ "refundRequest.requestedAt": 1 })
      .lean()
      .exec();
  }

  /** Approves a shop refund request or restores its previous fulfillment state. */
  public async resolveRefundRequest(
    orderId: string,
    adminId: string,
    input: RefundDecision,
  ) {
    if (input.decision === "approve") {
      const order = await this.orderModel.findOneAndUpdate(
        { _id: orderId, status: "refund_requested" },
        {
          $set: {
            "refundRequest.decision": "approved",
            "refundRequest.decisionNote": input.note,
            "refundRequest.decidedBy": adminId,
            "refundRequest.decidedAt": new Date(),
          },
        },
        { new: true },
      );
      if (!order) {
        throw new AppError(409, "REFUND_REQUEST_NOT_ACTIONABLE", "Refund request is not pending");
      }
      return this.requestRefund(orderId, input.note);
    }

    const order = await this.orderModel.findOneAndUpdate(
      {
        _id: orderId,
        status: "refund_requested",
        "refundRequest.previousStatus": { $in: ["paid", "processing", "ready_for_pickup"] },
      },
      [
        {
          $set: {
            status: "$refundRequest.previousStatus",
            "refundRequest.decision": "rejected",
            "refundRequest.decisionNote": input.note,
            "refundRequest.decidedBy": adminId,
            "refundRequest.decidedAt": new Date(),
          },
        },
      ],
      { new: true, runValidators: true },
    );
    if (!order) {
      throw new AppError(409, "REFUND_REQUEST_NOT_ACTIONABLE", "Refund request is not pending");
    }
    this.orderStatusPublisher.publish(
      {
        ...(order.userId ? { userId: order.userId } : {}),
        ...(order.sessionId ? { sessionId: order.sessionId } : {}),
      },
      {
        orderId,
        orderNumber: order.orderNumber,
        status: order.status,
        reason: "refund_rejected",
        occurredAt: new Date().toISOString(),
      },
    );
    orderEmailService.notifyAsync(order, "refund_rejected");
    return order;
  }

  private async fulfill(orderId: string, note: string): Promise<ResolutionResult> {
    const session = await mongoose.startSession();
    let purchasedItems: Array<{ productId: string; quantity: number }> = [];
    let identity: { userId?: string; sessionId?: string } = {};
    let statusUpdate:
      | { recipient: OrderStatusRecipient; event: OrderStatusEvent }
      | undefined;
    let emailOrder: InstanceType<typeof Order> | undefined;

    try {
      await session.withTransaction(async () => {
        const order = await this.orderModel.findOne({
          _id: orderId,
          status: "payment_review",
        }).session(session);
        if (!order) {
          throw new AppError(
            409,
            "PAYMENT_REVIEW_NOT_ACTIONABLE",
            "Order is not awaiting a payment review decision",
          );
        }
        const payment = await this.paymentModel.findOne({
          orderId,
          status: "paid",
        }).session(session);
        if (!payment) {
          throw new AppError(
            409,
            "PAID_PAYMENT_REQUIRED",
            "A paid payment record is required to fulfill this order",
          );
        }

        for (const item of order.items) {
          const reserved = await this.inventoryService.reserve(
            {
              productId: String(item.productId),
              ...(item.variantId ? { variantId: String(item.variantId) } : {}),
              quantity: item.quantity,
            },
            session,
          );
          if (!reserved) {
            throw new AppError(
              409,
              "INSUFFICIENT_STOCK",
              `${item.name} no longer has enough stock to fulfill the paid order`,
            );
          }
        }
        if (order.couponCode) {
          await this.couponModel.updateOne(
            { code: order.couponCode },
            { $inc: { usedCount: 1 } },
            { session },
          );
        }

        const now = new Date();
        order.status = "paid";
        order.paymentReview = {
          ...order.paymentReview,
          decision: "fulfill",
          note,
          decidedAt: now,
          resolvedAt: now,
        };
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
            reason: "shop_confirmed",
            occurredAt: now.toISOString(),
          },
        };
        emailOrder = order;
      });
    } finally {
      await session.endSession();
    }

    if (statusUpdate) {
      this.orderStatusPublisher.publish(statusUpdate.recipient, statusUpdate.event);
    }
    if (emailOrder) {
      orderEmailService.notifyAsync(emailOrder, "payment_confirmed");
    }

    for (const item of purchasedItems) {
      this.eventService.ingestAsync(
        {
          ...identity,
          type: "purchase",
          productId: item.productId,
          metadata: { orderId, quantity: item.quantity, paymentReview: true },
        },
        () => undefined,
      );
    }

    return { orderId, status: "paid", paymentStatus: "paid" };
  }

  private async requestRefund(orderId: string, note: string): Promise<ResolutionResult> {
    const stripe = this.stripeFactory();
    const session = await mongoose.startSession();
    let paymentIntentId = "";
    let existingRefundId: string | undefined;
    let refundAttempt = 0;
    let statusReason: "refund_requested" | "refund_approved" = "refund_requested";
    let statusUpdate:
      | { recipient: OrderStatusRecipient; event: OrderStatusEvent }
      | undefined;
    let emailOrder: InstanceType<typeof Order> | undefined;

    try {
      await session.withTransaction(async () => {
        const order = await this.orderModel.findById(orderId).session(session);
        if (
          !order ||
          !["payment_review", "refund_pending", "refund_requested"].includes(order.status)
        ) {
          throw new AppError(
            409,
            "PAYMENT_REVIEW_NOT_ACTIONABLE",
            "Order is not awaiting a payment review decision",
          );
        }
        statusReason =
          order.status === "refund_requested" ? "refund_approved" : "refund_requested";
        const payment = await this.paymentModel.findOne({ orderId }).session(session);
        if (!payment || !["paid", "refund_pending"].includes(payment.status)) {
          throw new AppError(
            409,
            "PAID_PAYMENT_REQUIRED",
            "A paid payment record is required to refund this order",
          );
        }
        if (!payment.paymentIntentId) {
          throw new AppError(
            409,
            "PAYMENT_INTENT_MISSING",
            "The paid payment has no Stripe PaymentIntent identifier",
          );
        }

        paymentIntentId = payment.paymentIntentId;
        const continuingPendingRefund = payment.status === "refund_pending";
        existingRefundId = continuingPendingRefund
          ? payment.refundId ?? undefined
          : undefined;
        if (!continuingPendingRefund) {
          payment.refundAttempt += 1;
          payment.refundId = null;
        }
        refundAttempt = payment.refundAttempt;
        payment.status = "refund_pending";
        payment.refundFailureReason = null;
        await payment.save({ session });

        order.status = "refund_pending";
        order.paymentReview = {
          ...order.paymentReview,
          decision: "refund",
          note,
          decidedAt: order.paymentReview?.decidedAt ?? new Date(),
        };
        await order.save({ session });
        statusUpdate = {
          recipient: {
            ...(order.userId ? { userId: order.userId } : {}),
            ...(order.sessionId ? { sessionId: order.sessionId } : {}),
          },
          event: {
            orderId,
            orderNumber: order.orderNumber,
            status: "refund_pending",
            paymentStatus: "refund_pending",
            reason: statusReason,
            occurredAt: new Date().toISOString(),
          },
        };
        emailOrder = order;
      });
    } finally {
      await session.endSession();
    }

    if (statusUpdate) {
      this.orderStatusPublisher.publish(statusUpdate.recipient, statusUpdate.event);
    }
    if (emailOrder) {
      orderEmailService.notifyAsync(emailOrder, statusReason);
    }

    const refund = existingRefundId
      ? await stripe.refunds.retrieve(existingRefundId)
      : await stripe.refunds.create(
        {
          payment_intent: paymentIntentId,
          reason: "requested_by_customer",
          metadata: { orderId },
        },
        { idempotencyKey: `payment-review-refund:${orderId}:${refundAttempt}` },
      );

    await this.paymentModel.updateOne(
      { orderId, status: "refund_pending" },
      { $set: { refundId: refund.id } },
    );

    return {
      orderId,
      status: "refund_pending",
      paymentStatus: "refund_pending",
      refundId: refund.id,
    };
  }
}
