import { Schema, model } from "mongoose";

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId, default: null },
    variantName: { type: String, default: null },
    variantSku: { type: String, default: null },
    variantAttributes: { type: Map, of: String, default: undefined },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    image: { type: String, default: null },
    unitPrice: { type: Number, required: true, min: 0 },
    originalUnitPrice: { type: Number, required: true, min: 0 },
    saleDiscount: { type: Number, required: true, min: 0, default: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const addressSchema = new Schema(
  {
    fullName: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    checkoutIdempotencyKey: {
      type: String,
      required: true,
      unique: true,
      sparse: true,
      index: true,
    },
    userId: { type: String, index: true },
    sessionId: { type: String, index: true },
    email: { type: String, required: true, lowercase: true },
    status: {
      type: String,
      required: true,
      enum: [
        "pending",
        "paid",
        "payment_review",
        "refund_pending",
        "processing",
        "ready_for_pickup",
        "shipping",
        "delivered",
        "delivery_failed",
        "refund_requested",
        "refunded",
        "cancelled",
      ],
      default: "pending",
      index: true,
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    originalSubtotal: { type: Number, required: true, min: 0 },
    productDiscount: { type: Number, required: true, min: 0, default: 0 },
    discount: { type: Number, required: true, min: 0, default: 0 },
    shipping: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "usd" },
    couponCode: { type: String, uppercase: true },
    reservationExpiresAt: { type: Date, index: true },
    assignedShipperId: { type: String, index: true },
    fulfillment: {
      confirmedAt: { type: Date },
      readyForPickupAt: { type: Date },
      assignedAt: { type: Date },
      pickedUpAt: { type: Date },
      deliveredAt: { type: Date },
      deliveryFailedAt: { type: Date },
      deliveryFailureReason: { type: String, maxlength: 1000 },
    },
    refundRequest: {
      requestedBy: { type: String },
      reason: { type: String, maxlength: 1000 },
      previousStatus: {
        type: String,
        enum: ["paid", "processing", "ready_for_pickup"],
      },
      requestedAt: { type: Date },
      decision: { type: String, enum: ["approved", "rejected"] },
      decisionNote: { type: String, maxlength: 1000 },
      decidedBy: { type: String },
      decidedAt: { type: Date },
    },
    paymentReview: {
      enteredAt: { type: Date },
      decision: { type: String, enum: ["fulfill", "refund"] },
      note: { type: String, maxlength: 1000 },
      decidedAt: { type: Date },
      resolvedAt: { type: Date },
    },
    shippingAddress: { type: addressSchema, required: true },
  },
  { timestamps: true },
);

export const Order = model("Order", orderSchema);
