import { Schema, model } from "mongoose";

const paymentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
    provider: { type: String, required: true, enum: ["stripe"], default: "stripe" },
    status: {
      type: String,
      required: true,
      enum: ["pending", "paid", "failed", "refund_pending", "refunded"],
      default: "pending",
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "usd" },
    checkoutSessionId: { type: String, unique: true, sparse: true },
    paymentIntentId: { type: String, sparse: true },
    refundId: { type: String, unique: true, sparse: true },
    refundAttempt: { type: Number, required: true, min: 0, default: 0 },
    refundFailureReason: { type: String },
    processedEventIds: { type: [String], default: [] },
    paidAt: { type: Date },
    refundedAt: { type: Date },
  },
  { timestamps: true },
);

export const Payment = model("Payment", paymentSchema);
