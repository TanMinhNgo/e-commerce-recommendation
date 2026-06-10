import { Schema, model } from "mongoose";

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
    addresses: {
      type: [{
        label: String,
        fullName: String,
        line1: String,
        line2: String,
        city: String,
        state: String,
        postalCode: String,
        country: String,
      }],
      default: [],
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const User = model("User", userSchema);
