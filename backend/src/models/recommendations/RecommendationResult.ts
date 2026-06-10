import { Schema, model } from "mongoose";

const recommendationItemSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    score: { type: Number, required: true },
    reasons: { type: [String], default: [] },
  },
  { _id: false },
);

const recommendationResultSchema = new Schema(
  {
    ownerType: { type: String, enum: ["user", "session", "anonymous"] },
    ownerId: { type: String, default: null },
    surface: {
      type: String,
      required: true,
      enum: ["feed", "trending", "similar", "cart_upsell", "search"],
    },
    context: { type: Schema.Types.Mixed, default: {} },
    items: { type: [recommendationItemSchema], default: [] },
    strategy: {
      type: String,
      required: true,
      enum: ["heuristic", "sagemaker", "fallback"],
    },
    modelVersion: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

recommendationResultSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
recommendationResultSchema.index({ ownerType: 1, ownerId: 1, createdAt: -1 });
recommendationResultSchema.index({ surface: 1, createdAt: -1 });

export const RecommendationResult = model(
  "RecommendationResult",
  recommendationResultSchema,
);
