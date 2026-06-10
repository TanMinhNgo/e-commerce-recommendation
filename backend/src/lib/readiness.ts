import mongoose from "mongoose";
import { isRedisRequired, redis } from "./redis.js";

export type DependencyStatus = {
  status: "up" | "down" | "disabled";
  latencyMs?: number;
};

export type ReadinessResult = {
  status: "ready" | "not_ready";
  checks: {
    mongodb: DependencyStatus;
    redis: DependencyStatus;
  };
  timestamp: string;
};

export type ReadinessChecker = () => Promise<ReadinessResult>;

const measure = async (check: () => Promise<void>): Promise<DependencyStatus> => {
  const startedAt = performance.now();

  try {
    await check();
    return {
      status: "up",
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch {
    return { status: "down" };
  }
};

const checkMongoDb = (): Promise<DependencyStatus> =>
  measure(async () => {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      throw new Error("MongoDB is not connected");
    }

    await mongoose.connection.db.admin().ping();
  });

const checkRedis = async (): Promise<DependencyStatus> => {
  if (!isRedisRequired()) {
    return { status: "disabled" };
  }

  return measure(async () => {
    if (redis.status !== "ready") {
      throw new Error("Redis is not connected");
    }

    await redis.ping();
  });
};

/**
 * Verifies that every dependency required to serve traffic is responsive.
 */
export const checkReadiness: ReadinessChecker = async () => {
  const [mongodb, redisStatus] = await Promise.all([
    checkMongoDb(),
    checkRedis(),
  ]);
  const ready =
    mongodb.status === "up" &&
    (redisStatus.status === "up" || redisStatus.status === "disabled");

  return {
    status: ready ? "ready" : "not_ready",
    checks: {
      mongodb,
      redis: redisStatus,
    },
    timestamp: new Date().toISOString(),
  };
};
