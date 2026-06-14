import { Schema, model } from "mongoose";

const addressSchema = new Schema({
  label: { type: String, required: true, trim: true, maxlength: 60 },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  line1: { type: String, required: true, trim: true, maxlength: 200 },
  line2: { type: String, default: "", trim: true, maxlength: 200 },
  city: { type: String, required: true, trim: true, maxlength: 100 },
  state: { type: String, required: true, trim: true, maxlength: 100 },
  postalCode: { type: String, required: true, trim: true, maxlength: 20 },
  country: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    minlength: 2,
    maxlength: 2,
  },
  isDefault: { type: Boolean, default: false },
});

const userSchema = new Schema(
  {
    clerkId: { type: String, required: true, unique: true, index: true },
    email: { type: String, lowercase: true, trim: true, index: true },
    firstName: { type: String, default: null },
    lastName: { type: String, default: null },
    imageUrl: { type: String, default: null },
    role: {
      type: String,
      required: true,
      enum: ["customer", "shop_staff", "shipper", "admin"],
      default: "customer",
      index: true,
    },
    preferences: {
      categories: { type: [String], default: [] },
      tags: { type: [String], default: [] },
    },
    addresses: { type: [addressSchema], default: [] },
    savedProductIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Product" }],
      default: [],
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const User = model("User", userSchema);
