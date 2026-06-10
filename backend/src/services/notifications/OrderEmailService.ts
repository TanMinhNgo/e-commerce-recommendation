import { env } from "../../config/env.js";
import { getResend } from "../../lib/resend.js";
import { logger } from "../../lib/logger.js";
import { enqueueOrderEmail } from "../../jobs/emailQueue.js";

export type EmailReason =
  | "order_created"
  | "payment_confirmed"
  | "payment_requires_review"
  | "shop_confirmed"
  | "ready_for_pickup"
  | "shipper_assigned"
  | "picked_up"
  | "order_delivered"
  | "delivery_failed"
  | "refund_requested"
  | "refund_approved"
  | "refund_rejected"
  | "refund_completed"
  | "refund_failed"
  | "checkout_expired";

interface EmailOrder {
  _id: unknown;
  orderNumber: string;
  email: string;
  status: string;
  total: number;
  currency: string;
  updatedAt?: Date;
  shippingAddress?: { fullName?: string } | null;
  fulfillment?: { deliveryFailureReason?: string | null } | null;
}

interface ResendClient {
  emails: {
    send(
      input: {
        from: string;
        to: string[];
        subject: string;
        html: string;
        text: string;
        replyTo?: string;
        tags: Array<{ name: string; value: string }>;
      },
      options: { idempotencyKey: string },
    ): Promise<{ data: { id: string } | null; error: { message: string } | null }>;
  };
}

const copy: Record<EmailReason, { subject: string; message: string }> = {
  order_created: {
    subject: "Order received",
    message: "We received your order and are waiting for payment confirmation.",
  },
  payment_confirmed: {
    subject: "Payment confirmed",
    message: "Your payment was confirmed. The shop will prepare your order shortly.",
  },
  payment_requires_review: {
    subject: "Payment is under review",
    message: "Your payment arrived after the reservation changed. Our team is reviewing it.",
  },
  shop_confirmed: {
    subject: "Order confirmed by the shop",
    message: "The shop confirmed your order and has started preparing it.",
  },
  ready_for_pickup: {
    subject: "Order is ready for pickup",
    message: "Your order is packed and ready for the assigned shipper.",
  },
  shipper_assigned: {
    subject: "A shipper was assigned",
    message: "A shipper has been assigned to your order.",
  },
  picked_up: {
    subject: "Order is on the way",
    message: "The shipper picked up your order and delivery is in progress.",
  },
  order_delivered: {
    subject: "Order delivered",
    message: "Your order was marked as delivered.",
  },
  delivery_failed: {
    subject: "Delivery attempt failed",
    message: "The delivery attempt was unsuccessful. The shop or shipper will follow up.",
  },
  refund_requested: {
    subject: "Refund is being reviewed",
    message: "A refund request was created for your order.",
  },
  refund_approved: {
    subject: "Refund approved",
    message: "Your refund was approved and is being processed.",
  },
  refund_rejected: {
    subject: "Refund request rejected",
    message: "The refund request was rejected and fulfillment will continue.",
  },
  refund_completed: {
    subject: "Refund completed",
    message: "Your refund was completed by the payment provider.",
  },
  refund_failed: {
    subject: "Refund needs review",
    message: "The refund could not be completed automatically. Our team is reviewing it.",
  },
  checkout_expired: {
    subject: "Checkout expired",
    message: "The unpaid checkout expired and its inventory reservation was released.",
  },
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[character] ?? character);

export class OrderEmailService {
  public constructor(
    private readonly clientFactory: () => ResendClient = getResend,
  ) {}

  public notifyAsync(order: EmailOrder, reason: EmailReason): void {
    if (!env.RESEND_API_KEY) {
      return;
    }
    if (env.EMAIL_QUEUE_ENABLED) {
      void enqueueOrderEmail({
        orderId: String(order._id),
        reason,
        version: String(order.updatedAt?.getTime() ?? order.status),
      }).catch((error) => {
        logger.error(
          { error, orderId: String(order._id), reason },
          "Could not enqueue order status email",
        );
      });
      return;
    }
    void this.send(order, reason).catch((error) => {
      logger.error(
        { error, orderId: String(order._id), reason },
        "Could not send order status email",
      );
    });
  }

  public async send(order: EmailOrder, reason: EmailReason): Promise<string> {
    const content = copy[reason];
    const orderUrl = `${env.FRONTEND_ORDER_URL}/${encodeURIComponent(String(order._id))}`;
    const recipientName = escapeHtml(order.shippingAddress?.fullName ?? "Customer");
    const total = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: order.currency.toUpperCase(),
    }).format(order.total / 100);
    const detail = reason === "delivery_failed" && order.fulfillment?.deliveryFailureReason
      ? `<p><strong>Reason:</strong> ${escapeHtml(order.fulfillment.deliveryFailureReason)}</p>`
      : "";
    const html = [
      `<h1>${escapeHtml(content.subject)}</h1>`,
      `<p>Hello ${recipientName},</p>`,
      `<p>${escapeHtml(content.message)}</p>`,
      detail,
      `<p><strong>Order:</strong> ${escapeHtml(order.orderNumber)}</p>`,
      `<p><strong>Total:</strong> ${escapeHtml(total)}</p>`,
      `<p><a href="${escapeHtml(orderUrl)}">View order</a></p>`,
    ].join("");
    const text = [
      content.subject,
      `Hello ${order.shippingAddress?.fullName ?? "Customer"},`,
      content.message,
      `Order: ${order.orderNumber}`,
      `Total: ${total}`,
      `View order: ${orderUrl}`,
    ].join("\n\n");
    const result = await this.clientFactory().emails.send(
      {
        from: env.RESEND_FROM_EMAIL,
        to: [order.email],
        subject: `${content.subject} - ${order.orderNumber}`,
        html,
        text,
        ...(env.RESEND_REPLY_TO ? { replyTo: env.RESEND_REPLY_TO } : {}),
        tags: [
          { name: "category", value: "order_status" },
          { name: "order_id", value: String(order._id) },
          { name: "status", value: order.status },
        ],
      },
      {
        idempotencyKey: `${reason}/${String(order._id)}/${order.updatedAt?.getTime() ?? order.status}`,
      },
    );
    if (result.error || !result.data) {
      throw new Error(result.error?.message ?? "Resend returned no email id");
    }
    return result.data.id;
  }
}

export const orderEmailService = new OrderEmailService();
