import { randomUUID } from "node:crypto";
import { Redis } from "ioredis";
import mongoose from "mongoose";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import { Product } from "./models/shop/Product.js";
import { InventoryService } from "./services/shop/InventoryService.js";
import { RedisCartStore } from "./services/shop/cartStores.js";

const mongoUri =
  process.env.INTEGRATION_MONGODB_URI ??
  "mongodb://127.0.0.1:27017/ecommerce_integration?replicaSet=rs0";
const redisUrl =
  process.env.INTEGRATION_REDIS_URL ?? "redis://127.0.0.1:6379/15";

const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 2,
});

beforeAll(async () => {
  await mongoose.connect(mongoUri);
  await Product.syncIndexes();
  await redis.flushdb();
});

afterAll(async () => {
  await Product.deleteMany({});
  await mongoose.disconnect();
  await redis.quit();
});

describe("MongoDB replica-set transactions", () => {
  it("rolls inventory changes back and commits them atomically", async () => {
    const product = await Product.create({
      name: "Integration Product",
      slug: `integration-${randomUUID()}`,
      description: "Transaction integration test product",
      price: 1000,
      stock: 5,
      variants: [],
      categories: [],
      tags: [],
    });
    const inventory = new InventoryService();
    const rollbackSession = await mongoose.startSession();
    await expect(
      rollbackSession.withTransaction(async () => {
        expect(
          await inventory.reserve(
            { productId: String(product._id), quantity: 2 },
            rollbackSession,
          ),
        ).toBe(true);
        throw new Error("force rollback");
      }),
    ).rejects.toThrow("force rollback");
    await rollbackSession.endSession();
    expect((await Product.findById(product._id).lean())?.stock).toBe(5);

    const commitSession = await mongoose.startSession();
    await commitSession.withTransaction(async () => {
      expect(
        await inventory.reserve(
          { productId: String(product._id), quantity: 2 },
          commitSession,
        ),
      ).toBe(true);
    });
    await commitSession.endSession();
    expect((await Product.findById(product._id).lean())?.stock).toBe(3);
  });
});

describe("Redis atomic cart operations", () => {
  it("atomically merges carts and rolls back stock conflicts", async () => {
    const store = new RedisCartStore(redis);
    await store.set("cart:user", {
      items: [{ productId: "product-1", quantity: 2 }],
      updatedAt: "2026-06-10T00:00:00.000Z",
    });
    await store.set("cart:guest", {
      items: [{ productId: "product-1", quantity: 3 }],
      updatedAt: "2026-06-10T00:00:00.000Z",
    });

    await expect(
      store.merge("cart:guest", "cart:user", { "product-1:": 4 }),
    ).rejects.toMatchObject({ code: "CART_MERGE_STOCK_CONFLICT" });
    expect((await store.get("cart:user"))?.items[0]?.quantity).toBe(2);
    expect((await store.get("cart:guest"))?.items[0]?.quantity).toBe(3);

    const merged = await store.merge(
      "cart:guest",
      "cart:user",
      { "product-1:": 5 },
    );
    expect(merged.items[0]?.quantity).toBe(5);
    expect(await store.get("cart:guest")).toBeNull();
  });
});
