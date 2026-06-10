import { Schema, model } from "mongoose";

const productImageSchema = new Schema(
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

const saleSchema = new Schema(
  {
    price: { type: Number, required: true, min: 0 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
  },
  { _id: false },
);

const productVariantSchema = new Schema({
  sku: { type: String, required: true, trim: true, uppercase: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  attributes: { type: Map, of: String, default: {} },
  price: { type: Number, required: true, min: 0 },
  sale: { type: saleSchema, default: null },
  stock: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true },
});

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, required: true, maxlength: 5000 },
    price: { type: Number, required: true, min: 0 },
    sale: { type: saleSchema, default: null },
    stock: { type: Number, required: true, min: 0 },
    variants: { type: [productVariantSchema], default: [] },
    images: { type: [productImageSchema], default: [] },
    categories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    tags: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    popularityScore: { type: Number, default: 0, index: true },
    embeddings: { type: [Number], default: [], select: false },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", description: "text", tags: "text" });
productSchema.index({ categories: 1, isActive: 1 });
productSchema.index({ popularityScore: -1, createdAt: -1 });
productSchema.index({ "variants.sku": 1 });

export const Product = model("Product", productSchema);
