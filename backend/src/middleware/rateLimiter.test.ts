import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimiter.js";

describe("rate limiter", () => {
  it("returns the standard error envelope after the request limit", async () => {
    const app = express();
    app.use(createRateLimiter(2, "test"));
    app.get("/", (_request, response) => response.json({ ok: true }));

    expect((await request(app).get("/")).status).toBe(200);
    expect((await request(app).get("/")).status).toBe(200);
    const limited = await request(app).get("/");

    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(limited.headers.ratelimit).toBeDefined();
  });
});
