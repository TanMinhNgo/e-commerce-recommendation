import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import type Stripe from "stripe";
import { env } from "../../config/env.js";
import { getStripe } from "../../lib/stripe.js";
import { Order } from "../../models/shop/Order.js";
import { Payment } from "../../models/shop/Payment.js";
import { Product } from "../../models/shop/Product.js";
import type { CartIdentity, CheckoutInput } from "../../types/schemas.js";
import { AppError } from "../../utils/AppError.js";
import type { CartService, HydratedCart } from "../shop/CartService.js";
import type { CouponService } from "../shop/CouponService.js";
import { InventoryService } from "../shop/InventoryService.js";
import { orderEmailService } from "../notifications/OrderEmailService.js";

export interface CheckoutQuote {
  items: HydratedCart["items"];
  originalSubtotal: number;
  productDiscount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  currency: "usd";
  couponCode: string | null;
  voucherCode: string | null;
}

interface CheckoutResult {
  orderId: string;
  checkoutUrl: string | null;
}

export class CheckoutService {
  public constructor(
    private readonly cartService: CartService,
    private readonly couponService: CouponService,
    private readonly orderModel = Order,
    private readonly paymentModel = Payment,
    private readonly productModel = Product,
    private readonly inventoryService = new InventoryService(productModel),
  ) {}

  /** Recalculates the entire checkout quote from server-owned product and coupon data. */
  public async quote(identity: CartIdentity, voucherCode?: string): Promise<CheckoutQuote> {
    const cart = await this.cartService.get(identity);
    if (cart.items.length === 0) {
      throw new AppError(400, "CART_EMPTY", "Cart is empty");
    }
    const unavailable = cart.items.find((item) => item.quantity > item.stock);
    if (unavailable) {
      throw new AppError(
        409,
        "INSUFFICIENT_STOCK",
        `${unavailable.name} no longer has enough stock`,
      );
    }
    const coupon = await this.couponService.apply(voucherCode, cart.items);
    const discount = coupon?.discount ?? 0;
    const originalSubtotal = cart.items.reduce(
      (total, item) => total + item.originalUnitPrice * item.quantity,
      0,
    );
    const shipping = cart.subtotal - discount >= 10000 ? 0 : 1000;
    return {
      items: cart.items,
      originalSubtotal,
      productDiscount: originalSubtotal - cart.subtotal,
      subtotal: cart.subtotal,
      discount,
      shipping,
      total: cart.subtotal - discount + shipping,
      currency: "usd",
      couponCode: coupon?.code ?? null,
      voucherCode: coupon?.code ?? null,
    };
  }

  /** Creates or resumes one checkout for a stable client-provided idempotency key. */
  public async createCheckout(
    identity: CartIdentity,
    input: CheckoutInput,
    clientIdempotencyKey: string,
  ): Promise<CheckoutResult> {
    const idempotencyKey = this.hashIdempotencyKey(identity, clientIdempotencyKey);
    const existingOrder = await this.orderModel.findOne({ checkoutIdempotencyKey: idempotencyKey });
    if (existingOrder) {
      return this.resumeCheckout(existingOrder, identity, idempotencyKey);
    }

    const quote = await this.quote(identity, input.voucherCode ?? input.couponCode);
    const session = await mongoose.startSession();
    let orderId = "";

    try {
      await session.withTransaction(async () => {
        for (const item of quote.items) {
          const reserved = await this.inventoryService.reserve(item, session);
          if (!reserved) {
            throw new AppError(409, "INSUFFICIENT_STOCK", `${item.name} is out of stock`);
          }
        }

        const order = new this.orderModel({
          orderNumber: `ORD-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`,
          checkoutIdempotencyKey: idempotencyKey,
          ...(identity.userId === undefined ? {} : { userId: identity.userId }),
          ...(identity.sessionId === undefined ? {} : { sessionId: identity.sessionId }),
          email: input.email,
          status: "pending",
          items: quote.items.map((item) => ({
            productId: item.productId,
            ...(item.variantId ? { variantId: item.variantId } : {}),
            ...(item.variantName ? { variantName: item.variantName } : {}),
            ...(item.variantSku ? { variantSku: item.variantSku } : {}),
            ...(item.variantAttributes
              ? { variantAttributes: item.variantAttributes }
              : {}),
            name: item.name,
            slug: item.slug,
            image: item.image,
            unitPrice: item.unitPrice,
            originalUnitPrice: item.originalUnitPrice,
            saleDiscount: item.saleDiscount,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
          })),
          subtotal: quote.subtotal,
          originalSubtotal: quote.originalSubtotal,
          productDiscount: quote.productDiscount,
          discount: quote.discount,
          shipping: quote.shipping,
          total: quote.total,
          currency: quote.currency,
          ...(quote.couponCode ? { couponCode: quote.couponCode } : {}),
          reservationExpiresAt: new Date(Date.now() + 35 * 60 * 1000),
          shippingAddress: {
            fullName: input.shippingAddress.fullName,
            line1: input.shippingAddress.line1,
            ...(input.shippingAddress.line2 === undefined
              ? {}
              : { line2: input.shippingAddress.line2 }),
            city: input.shippingAddress.city,
            state: input.shippingAddress.state,
            postalCode: input.shippingAddress.postalCode,
            country: input.shippingAddress.country,
          },
        });
        await order.save({ session });
        orderId = String(order._id);

        const payment = new this.paymentModel({
          orderId: order._id,
          provider: "stripe",
          status: "pending",
          amount: quote.total,
          currency: quote.currency,
        });
        await payment.save({ session });
        if (quote.couponCode) {
          await this.couponService.incrementUsage(quote.couponCode, session);
        }
      });
    } catch (error) {
      await session.endSession();
      if (this.isDuplicateKeyError(error)) {
        const concurrentOrder = await this.orderModel.findOne({
          checkoutIdempotencyKey: idempotencyKey,
        });
        if (concurrentOrder) {
          return this.resumeCheckout(concurrentOrder, identity, idempotencyKey);
        }
      }
      throw error;
    }
    await session.endSession();

    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new AppError(500, "ORDER_NOT_FOUND_AFTER_CREATE", "Created order could not be loaded");
    }
    return this.resumeCheckout(order, identity, idempotencyKey);
  }

  private async resumeCheckout(
    order: InstanceType<typeof Order>,
    identity: CartIdentity,
    idempotencyKey: string,
  ): Promise<CheckoutResult> {
    if (!this.isOwner(order, identity)) {
      throw new AppError(409, "IDEMPOTENCY_KEY_CONFLICT", "Idempotency key is already in use");
    }
    if (order.status === "cancelled" || order.status === "refunded") {
      throw new AppError(
        409,
        "CHECKOUT_NOT_RESUMABLE",
        `Order in ${order.status} state cannot resume checkout`,
      );
    }

    const payment = await this.paymentModel.findOne({ orderId: order._id });
    if (!payment) {
      throw new AppError(500, "PAYMENT_RECORD_MISSING", "Order payment record is missing");
    }

    const stripe = getStripe();
    let checkout: Stripe.Checkout.Session;
    if (payment.checkoutSessionId) {
      checkout = await stripe.checkout.sessions.retrieve(payment.checkoutSessionId);
    } else {
      checkout = await this.createStripeSession(order, idempotencyKey);
      payment.checkoutSessionId = checkout.id;
      await payment.save();
    }

    if (checkout.status === "expired") {
      throw new AppError(409, "CHECKOUT_SESSION_EXPIRED", "Checkout session has expired");
    }
    if (checkout.expires_at) {
      await this.orderModel.updateOne(
        { _id: order._id, status: "pending" },
        { reservationExpiresAt: new Date(checkout.expires_at * 1000 + 30_000) },
      );
    }
    await this.cartService.clear(identity);
    orderEmailService.notifyAsync(order, "order_created");
    return { orderId: String(order._id), checkoutUrl: checkout.url };
  }

  private async createStripeSession(
    order: InstanceType<typeof Order>,
    idempotencyKey: string,
  ): Promise<Stripe.Checkout.Session> {
    const stripe = getStripe();
    const stripeCouponId =
      order.discount > 0
        ? await this.createStripeCoupon(order.discount, order.currency, idempotencyKey)
        : null;

    return stripe.checkout.sessions.create(
      {
        mode: "payment",
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
        success_url: env.STRIPE_SUCCESS_URL,
        cancel_url: env.STRIPE_CANCEL_URL,
        customer_email: order.email,
        metadata: { orderId: String(order._id) },
        line_items: order.items.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: order.currency,
            unit_amount: item.unitPrice,
            product_data: {
              name: item.variantName ? `${item.name} - ${item.variantName}` : item.name,
            },
          },
        })),
        ...(order.shipping > 0
          ? {
              shipping_options: [{
                shipping_rate_data: {
                  type: "fixed_amount" as const,
                  display_name: "Standard shipping",
                  fixed_amount: { amount: order.shipping, currency: order.currency },
                },
              }],
            }
          : {}),
        ...(stripeCouponId ? { discounts: [{ coupon: stripeCouponId }] } : {}),
      },
      { idempotencyKey: `checkout:${idempotencyKey}` },
    );
  }

  private async createStripeCoupon(
    amount: number,
    currency: string,
    idempotencyKey: string,
  ): Promise<string> {
    const coupon = await getStripe().coupons.create(
      {
        amount_off: amount,
        currency,
        duration: "once",
        name: "Order discount",
      },
      { idempotencyKey: `coupon:${idempotencyKey}` },
    );
    return coupon.id;
  }

  private hashIdempotencyKey(identity: CartIdentity, key: string): string {
    const owner = identity.userId ? `user:${identity.userId}` : `session:${identity.sessionId}`;
    return createHash("sha256").update(`${owner}:${key}`).digest("hex");
  }

  private isOwner(order: InstanceType<typeof Order>, identity: CartIdentity): boolean {
    return identity.userId
      ? order.userId === identity.userId
      : order.sessionId === identity.sessionId;
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: unknown }).code === 11000
    );
  }
}
