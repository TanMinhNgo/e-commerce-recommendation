import { Schema, model } from "mongoose";

const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    discountType: { type: String, required: true, enum: ["percent", "fixed"] },
    discountValue: { type: Number, required: true, min: 1 },
    scope: {
      type: String,
      required: true,
      enum: ["order", "products", "categories"],
      default: "order",
    },
    productIds: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    categoryIds: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    minOrderAmount: { type: Number, required: true, min: 0, default: 0 },
    maxDiscountAmount: { type: Number, min: 1, default: null },
    maxUses: { type: Number, min: 1, default: null },
    usedCount: { type: Number, min: 0, default: 0 },
    startsAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

couponSchema.index({ code: 1, isActive: 1 });

export const Coupon = model("Coupon", couponSchema);
