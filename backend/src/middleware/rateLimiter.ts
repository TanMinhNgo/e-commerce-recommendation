import { rateLimit, type Options } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { env } from "../config/env.js";
import { redis } from "../lib/redis.js";

type RedisReply = boolean | number | string | Array<boolean | number | string>;

const createStore = (prefix: string): RedisStore | undefined => {
  if (env.RATE_LIMIT_STORE !== "redis") {
    return undefined;
  }
  return new RedisStore({
    prefix: `rate-limit:${prefix}:`,
    sendCommand: async (...args: string[]): Promise<RedisReply> =>
      (await redis.call(args[0] ?? "", ...args.slice(1))) as RedisReply,
  });
};

export const createRateLimiter = (limit: number, prefix: string) => {
  const store = createStore(prefix);
  const options: Partial<Options> = {
    windowMs: 60_000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        data: null,
        meta: null,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: "Too many requests, please try again later",
        },
      });
    },
    ...(store ? { store } : {}),
  };
  return rateLimit(options);
};

export const createRateLimiters = () => ({
  general: createRateLimiter(100, "general"),
  checkout: createRateLimiter(10, "checkout"),
  recommendations: createRateLimiter(200, "recommendations"),
});
