import type { ConnectionOptions } from "bullmq";
import { env } from "../config/env.js";

export const createBullMqConnectionOptions = (
  maxRetriesPerRequest: number | null,
): ConnectionOptions => {
  const url = new URL(env.REDIS_URL);
  const database = url.pathname.slice(1);

  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 6379,
    maxRetriesPerRequest,
    ...(url.username ? { username: decodeURIComponent(url.username) } : {}),
    ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
    ...(database ? { db: Number(database) } : {}),
    ...(url.protocol === "rediss:" ? { tls: {} } : {}),
  };
};
