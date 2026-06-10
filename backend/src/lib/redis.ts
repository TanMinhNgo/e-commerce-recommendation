import { Redis } from "ioredis";
import { env } from "../config/env.js";

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 2,
  enableOfflineQueue: false,
});

export const connectRedis = async (): Promise<void> => {
  if (redis.status === "wait") {
    await redis.connect();
  }
};

export const disconnectRedis = async (): Promise<void> => {
  if (redis.status !== "end") {
    await redis.quit();
  }
};

export const isRedisRequired = (): boolean =>
  env.CART_STORE === "redis" ||
  env.RATE_LIMIT_STORE === "redis" ||
  env.RECOMMENDATION_CACHE_STORE === "redis" ||
  env.RESERVATION_QUEUE_ENABLED ||
  env.RETRAIN_QUEUE_ENABLED ||
  env.ORDER_EVENT_QUEUE_ENABLED ||
  env.EMAIL_QUEUE_ENABLED ||
  env.SOCKET_IO_REDIS_ADAPTER_ENABLED;
