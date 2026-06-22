import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

const mocks = vi.hoisted(() => {
  const session = {
    withTransaction: vi.fn(async (callback: () => Promise<void>) => callback()),
    endSession: vi.fn(),
  };
  const stripe = {
    checkout: {
      sessions: {
        create: vi.fn(),
        retrieve: vi.fn(),
      },
    },
    coupons: {
      create: vi.fn(),
    },
    webhooks: {
      constructEvent: vi.fn(),
    },
  };
  return { session, stripe };
});

vi.mock("mongoose", async (importOriginal) => {
  const actual = await importOriginal<typeof import("mongoose")>();
  return {
    ...actual,
    default: {
      ...actual.default,
      startSession: vi.fn(async () => mocks.session),
    },
  };
});

vi.mock("../../lib/stripe.js", () => ({
  getStripe: () => mocks.stripe,
}));

vi.mock("../notifications/OrderEmailService.js", () => ({
  orderEmailService: { notifyAsync: vi.fn() },
}));

interface FakeOrderData {
  _id?: string;
  orderNumber?: string;
  userId?: string;
  sessionId?: string;
  email?: string;
  status?: string;
  items?: Array<{ productId: string; quantity: number; unitPrice: number; name: string }>;
  subtotal?: number;
  originalSubtotal?: number;
  productDiscount?: number;
  discount?: number;
  shipping?: number;
  total?: number;
  currency?: string;
  reservationExpiresAt?: Date | null;
  paymentReview?: Record<string, unknown>;
}

class FakeOrder {
  public static findOne = vi.fn();
  public static findById = vi.fn();
  public static updateOne = vi.fn();

  public _id = "order_1";
  public orderNumber = "ORD-1";
  public userId?: string;
  public sessionId?: string;
  public email = "buyer@example.com";
  public status = "pending";
  public items = [{ productId: "507f1f77bcf86cd799439011", quantity: 1, unitPrice: 5000, name: "Bag" }];
  public subtotal = 5000;
  public originalSubtotal = 5000;
  public productDiscount = 0;
  public discount = 0;
  public shipping = 1000;
  public total = 6000;
  public currency = "usd";
  public reservationExpiresAt: Date | null = new Date();
  public paymentReview?: Record<string, unknown>;
  public save = vi.fn(async () => this);

  public constructor(data: FakeOrderData = {}) {
    Object.assign(this, data);
  }
}

class FakePayment {
  public static findOne = vi.fn();

  public orderId = "order_1";
  public status = "pending";
  public amount = 6000;
  public currency = "usd";
  public checkoutSessionId?: string;
  public paymentIntentId?: string;
  public refundId?: string;
  public refundFailureReason?: string | null;
  public processedEventIds: string[] = [];
  public save = vi.fn(async () => this);

  public constructor(data: Partial<FakePayment> = {}) {
    Object.assign(this, data);
  }
}

const queryResult = <T>(value: T) => ({
  session: vi.fn(async () => value),
});

const completedEvent = (
  eventId: string,
  overrides: Partial<Stripe.Checkout.Session> = {},
): Stripe.CheckoutSessionCompletedEvent => ({
  id: eventId,
  type: "checkout.session.completed",
  data: {
    object: {
      id: "cs_test_1",
      object: "checkout.session",
      amount_total: 6000,
      payment_status: "paid",
      payment_intent: "pi_test_1",
      metadata: { orderId: "order_1" },
      ...overrides,
    } as Stripe.Checkout.Session,
  },
} as Stripe.CheckoutSessionCompletedEvent);

const expiredEvent = (): Stripe.CheckoutSessionExpiredEvent => ({
  id: "evt_expired",
  type: "checkout.session.expired",
  data: {
    object: {
      id: "cs_test_1",
      object: "checkout.session",
      metadata: { orderId: "order_1" },
    } as Stripe.Checkout.Session,
  },
} as Stripe.CheckoutSessionExpiredEvent);

describe("Stripe checkout and webhook flows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    mocks.stripe.checkout.sessions.create.mockResolvedValue({
      id: "cs_test_1",
      status: "open",
      url: "https://checkout.stripe.test/session",
      expires_at: 1_800_000_000,
    });
    mocks.stripe.checkout.sessions.retrieve.mockResolvedValue({
      id: "cs_test_1",
      status: "open",
      url: "https://checkout.stripe.test/session",
      expires_at: 1_800_000_000,
    });
    mocks.stripe.coupons.create.mockResolvedValue({ id: "coupon_test" });
  });

  it("creates a Stripe checkout session and reuses it for idempotent retries", async () => {
    const { CheckoutService } = await import("./CheckoutService.js");
    const order = new FakeOrder({ userId: "user_1" });
    const payment = new FakePayment({ orderId: order._id });
    const cartService = {
      get: vi.fn(async () => ({
        key: "cart:user_1",
        itemCount: 1,
        subtotal: 5000,
        updatedAt: new Date().toISOString(),
        items: [{
          productId: "507f1f77bcf86cd799439011",
          categoryIds: [],
          name: "Bag",
          slug: "bag",
          image: null,
          unitPrice: 5000,
          originalUnitPrice: 5000,
          saleDiscount: 0,
          isOnSale: false,
          discountPercent: 0,
          stock: 3,
          quantity: 1,
          lineTotal: 5000,
        }],
      })),
      clear: vi.fn(),
    };
    const couponService = { apply: vi.fn(async () => null), incrementUsage: vi.fn() };
    const inventoryService = { reserve: vi.fn(async () => true) };
    FakeOrder.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(order);
    FakeOrder.findById.mockResolvedValue(order);
    FakePayment.findOne.mockResolvedValue(payment);
    payment.save = vi.fn(async () => {
      payment.checkoutSessionId = "cs_test_1";
      return payment;
    });

    const service = new CheckoutService(
      cartService as never,
      couponService as never,
      FakeOrder as never,
      FakePayment as never,
      undefined,
      inventoryService as never,
    );
    const input = {
      email: "buyer@example.com",
      shippingAddress: {
        fullName: "Buyer",
        line1: "1 Main",
        city: "Saigon",
        state: "HCMC",
        postalCode: "70000",
        country: "VN",
      },
    };

    await expect(service.createCheckout({ userId: "user_1" }, input, "idem-key-123456")).resolves.toEqual({
      orderId: "order_1",
      checkoutUrl: "https://checkout.stripe.test/session",
    });
    await expect(service.createCheckout({ userId: "user_1" }, input, "idem-key-123456")).resolves.toEqual({
      orderId: "order_1",
      checkoutUrl: "https://checkout.stripe.test/session",
    });

    expect(mocks.stripe.checkout.sessions.create).toHaveBeenCalledOnce();
    expect(mocks.stripe.checkout.sessions.retrieve).toHaveBeenCalledOnce();
  });

  it("marks completed checkout sessions paid and ignores duplicate events", async () => {
    const { PaymentService } = await import("./PaymentService.js");
    const payment = new FakePayment();
    const order = new FakeOrder({ userId: "user_1" });
    FakePayment.findOne.mockReturnValue(queryResult(payment));
    FakeOrder.findById.mockReturnValue(queryResult(order));
    mocks.stripe.webhooks.constructEvent
      .mockReturnValueOnce(completedEvent("evt_completed"))
      .mockReturnValueOnce(completedEvent("evt_completed"));
    const eventService = { ingestAsync: vi.fn() };
    const publisher = { publish: vi.fn() };
    const service = new PaymentService(
      eventService as never,
      { release: vi.fn() } as never,
      FakeOrder as never,
      FakePayment as never,
      publisher as never,
    );

    await service.handleWebhook(Buffer.from("{}"), "sig");
    await service.handleWebhook(Buffer.from("{}"), "sig");

    expect(payment.status).toBe("paid");
    expect(order.status).toBe("paid");
    expect(payment.processedEventIds).toEqual(["evt_completed"]);
    expect(publisher.publish).toHaveBeenCalledOnce();
    expect(eventService.ingestAsync).toHaveBeenCalledOnce();
  });

  it("releases reservations for expired checkout sessions", async () => {
    const { PaymentService } = await import("./PaymentService.js");
    const reservationService = { release: vi.fn(async () => true) };
    mocks.stripe.webhooks.constructEvent.mockReturnValue(expiredEvent());
    const service = new PaymentService(
      { ingestAsync: vi.fn() } as never,
      reservationService as never,
      FakeOrder as never,
      FakePayment as never,
      { publish: vi.fn() } as never,
    );

    await service.handleWebhook(Buffer.from("{}"), "sig");

    expect(reservationService.release).toHaveBeenCalledWith("order_1", "evt_expired");
  });

  it("moves delayed paid events for cancelled orders into payment review", async () => {
    const { PaymentService } = await import("./PaymentService.js");
    const payment = new FakePayment();
    const order = new FakeOrder({ status: "cancelled", userId: "user_1" });
    FakePayment.findOne.mockReturnValue(queryResult(payment));
    FakeOrder.findById.mockReturnValue(queryResult(order));
    mocks.stripe.webhooks.constructEvent.mockReturnValue(completedEvent("evt_delayed"));
    const publisher = { publish: vi.fn() };
    const service = new PaymentService(
      { ingestAsync: vi.fn() } as never,
      { release: vi.fn() } as never,
      FakeOrder as never,
      FakePayment as never,
      publisher as never,
    );

    await service.handleWebhook(Buffer.from("{}"), "sig");

    expect(payment.status).toBe("paid");
    expect(order.status).toBe("payment_review");
    expect(order.paymentReview).toBeDefined();
    expect(publisher.publish).toHaveBeenCalledWith(
      { userId: "user_1" },
      expect.objectContaining({ reason: "payment_requires_review" }),
    );
  });

  it("handles out-of-order refund events by payment intent", async () => {
    const { PaymentService } = await import("./PaymentService.js");
    const payment = new FakePayment({ status: "paid", paymentIntentId: "pi_test_1" });
    const order = new FakeOrder({ status: "paid", userId: "user_1" });
    FakePayment.findOne.mockReturnValue(queryResult(payment));
    FakeOrder.findById.mockReturnValue(queryResult(order));
    mocks.stripe.webhooks.constructEvent.mockReturnValue({
      id: "evt_refund",
      type: "refund.updated",
      data: {
        object: {
          id: "re_test_1",
          object: "refund",
          status: "succeeded",
          payment_intent: "pi_test_1",
          metadata: {},
        } as Stripe.Refund,
      },
    } as Stripe.RefundUpdatedEvent);
    const publisher = { publish: vi.fn() };
    const service = new PaymentService(
      { ingestAsync: vi.fn() } as never,
      { release: vi.fn() } as never,
      FakeOrder as never,
      FakePayment as never,
      publisher as never,
    );

    await service.handleWebhook(Buffer.from("{}"), "sig");

    expect(payment.status).toBe("refunded");
    expect(order.status).toBe("refunded");
    expect(payment.processedEventIds).toEqual(["evt_refund"]);
    expect(publisher.publish).toHaveBeenCalledWith(
      { userId: "user_1" },
      expect.objectContaining({ reason: "refund_completed" }),
    );
  });
});
