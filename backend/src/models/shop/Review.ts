import { Schema, model } from "mongoose";

const reviewImageSchema = new Schema(
  {
    fileId: { type: String, required: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: null },
    width: { type: Number, default: null, min: 1 },
    height: { type: Number, default: null, min: 1 },
  },
  { _id: false },
);

const reviewSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    userId: { type: String, required: true, index: true, select: false },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    images: { type: [reviewImageSchema], default: [] },
    verifiedPurchase: { type: Boolean, required: true, default: false, index: true },
  },
  { timestamps: true },
);

reviewSchema.index({ productId: 1, userId: 1 }, { unique: true });
reviewSchema.index({ productId: 1, createdAt: -1 });
reviewSchema.set("toJSON", {
  transform: (_document, returned) => {
    const { userId: _userId, ...publicReview } = returned;
    return publicReview;
  },
});

export const Review = model("Review", reviewSchema);
