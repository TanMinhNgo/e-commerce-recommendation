import { Schema, model } from "mongoose";

const productFeatureSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      unique: true,
    },
    categoryIds: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    popularityScore: { type: Number, required: true, default: 0 },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0 },
    isOnSale: { type: Boolean, required: true, default: false },
    modelVersion: { type: String, required: true },
    generatedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

productFeatureSchema.index({ generatedAt: -1 });
productFeatureSchema.index({ categoryIds: 1, popularityScore: -1 });

export const ProductFeature = model("ProductFeature", productFeatureSchema);
