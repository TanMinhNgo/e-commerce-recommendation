import { Category } from "../models/shop/Category.js";
import { Product } from "../models/shop/Product.js";
import { Coupon } from "../models/shop/Coupon.js";
import { connectDatabase, disconnectDatabase } from "../lib/mongoose.js";
import { logger } from "../lib/logger.js";

const seed = async (): Promise<void> => {
  await connectDatabase();

  const categoryDefinitions = [
    { name: "Electronics", slug: "electronics" },
    { name: "Fashion", slug: "fashion" },
    { name: "Home", slug: "home" },
  ];

  const categories = await Promise.all(
    categoryDefinitions.map((category) =>
      Category.findOneAndUpdate({ slug: category.slug }, category, {
        upsert: true,
        new: true,
        runValidators: true,
      }),
    ),
  );

  const categoryBySlug = new Map(categories.map((category) => [category.slug, category._id]));
  const products = [
    {
      name: "Wireless Headphones",
      slug: "wireless-headphones",
      description: "Comfortable wireless headphones with active noise cancellation.",
      price: 12900,
      stock: 40,
      categories: [categoryBySlug.get("electronics")],
      tags: ["audio", "wireless", "headphones"],
      popularityScore: 35,
    },
    {
      name: "Everyday Backpack",
      slug: "everyday-backpack",
      description: "A durable backpack designed for work, travel, and daily use.",
      price: 6900,
      stock: 75,
      categories: [categoryBySlug.get("fashion")],
      tags: ["bag", "travel", "work"],
      popularityScore: 20,
    },
    {
      name: "Minimal Desk Lamp",
      slug: "minimal-desk-lamp",
      description: "Adjustable LED desk lamp with warm and cool light modes.",
      price: 4900,
      stock: 30,
      categories: [categoryBySlug.get("home")],
      tags: ["lighting", "desk", "office"],
      popularityScore: 25,
    },
  ];

  await Promise.all(
    products.map((product) =>
      Product.findOneAndUpdate({ slug: product.slug }, product, {
        upsert: true,
        new: true,
        runValidators: true,
      }),
    ),
  );

  await Coupon.findOneAndUpdate(
    { code: "WELCOME10" },
    {
      code: "WELCOME10",
      name: "Welcome 10% off",
      description: "10% off the first qualifying order",
      scope: "order",
      discountType: "percent",
      discountValue: 10,
      minOrderAmount: 3000,
      maxDiscountAmount: 3000,
      maxUses: 1000,
      usedCount: 0,
      startsAt: new Date("2026-01-01T00:00:00.000Z"),
      expiresAt: new Date("2027-01-01T00:00:00.000Z"),
      isActive: true,
    },
    { upsert: true, new: true, runValidators: true },
  );

  logger.info(
    { categories: categories.length, products: products.length, coupons: 1 },
    "Seed completed",
  );
};

seed()
  .catch((error: unknown) => {
    logger.error({ error }, "Seed failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
