import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import {
  httpRequestDurationSeconds,
  httpRequestsTotal,
} from "../lib/metrics.js";

const requestIdPattern = /^[A-Za-z0-9._-]{8,128}$/;

export const requestIdGenerator = (
  request: { headers: Record<string, unknown> },
  response: { setHeader(name: string, value: string): void },
): string => {
  const supplied = request.headers["x-request-id"];
  const requestId =
    typeof supplied === "string" && requestIdPattern.test(supplied)
      ? supplied
      : randomUUID();
  response.setHeader("x-request-id", requestId);
  return requestId;
};

export const metricsMiddleware: RequestHandler = (request, response, next) => {
  const startedAt = process.hrtime.bigint();
  response.on("finish", () => {
    if (request.path === "/metrics") {
      return;
    }
    const routePath =
      typeof request.route?.path === "string"
        ? `${request.baseUrl}${request.route.path}`
        : "unmatched";
    const labels = {
      method: request.method,
      route: routePath || "/",
      status_code: String(response.statusCode),
    };
    httpRequestsTotal.inc(labels);
    httpRequestDurationSeconds.observe(
      labels,
      Number(process.hrtime.bigint() - startedAt) / 1_000_000_000,
    );
  });
  next();
};
