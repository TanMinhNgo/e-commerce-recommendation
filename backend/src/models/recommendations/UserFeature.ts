import { Schema, model } from "mongoose";

const userFeatureSchema = new Schema(
  {
    ownerType: {
      type: String,
      required: true,
      enum: ["user", "session"],
    },
    ownerId: { type: String, required: true },
    categoryWeights: { type: Map, of: Number, default: {} },
    tagWeights: { type: Map, of: Number, default: {} },
    eventCounts: { type: Map, of: Number, default: {} },
    lastEventAt: { type: Date, default: null },
    modelVersion: { type: String, required: true },
    generatedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

userFeatureSchema.index({ ownerType: 1, ownerId: 1 }, { unique: true });
userFeatureSchema.index({ generatedAt: -1 });

export const UserFeature = model("UserFeature", userFeatureSchema);
