import { Schema, model } from "mongoose";

const behaviorEventSchema = new Schema(
  {
    userId: { type: String, index: true },
    sessionId: { type: String, index: true },
    type: {
      type: String,
      required: true,
      enum: ["view", "click", "like", "purchase", "search", "addToCart"],
      index: true,
    },
    productId: { type: Schema.Types.ObjectId, ref: "Product", index: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false },
);

behaviorEventSchema.index({ productId: 1, type: 1, timestamp: -1 });
behaviorEventSchema.index({ userId: 1, timestamp: -1 });

export const BehaviorEvent = model("BehaviorEvent", behaviorEventSchema);
