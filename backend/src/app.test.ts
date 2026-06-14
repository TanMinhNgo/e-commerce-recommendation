import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { guestSessionService } from "./services/auth/GuestSessionService.js";

describe("API foundation", () => {
  const guestSessionToken = guestSessionService.issue().sessionToken;

  it("returns the standard envelope from health check", async () => {
    const response = await request(createApp()).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("ok");
    expect(response.body.meta).toBeNull();
    expect(response.body.error).toBeNull();
    expect(response.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("preserves correlation IDs and exposes Prometheus metrics", async () => {
    await request(createApp())
      .get("/health")
      .set("x-request-id", "health-check-123");
    const response = await request(createApp()).get("/metrics");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/plain");
    expect(response.text).toContain("ecommerce_http_requests_total");
  });

  it("returns readiness details when required dependencies are responsive", async () => {
    const response = await request(createApp({
      readinessChecker: async () => ({
        status: "ready",
        checks: {
          mongodb: { status: "up", latencyMs: 2 },
          redis: { status: "disabled" },
        },
        timestamp: "2026-06-07T00:00:00.000Z",
      }),
    })).get("/ready");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: {
        status: "ready",
        checks: {
          mongodb: { status: "up" },
          redis: { status: "disabled" },
        },
      },
      meta: null,
      error: null,
    });
  });

  it("returns 503 when a required dependency is unavailable", async () => {
    const response = await request(createApp({
      readinessChecker: async () => ({
        status: "not_ready",
        checks: {
          mongodb: { status: "down" },
          redis: { status: "up", latencyMs: 1 },
        },
        timestamp: "2026-06-07T00:00:00.000Z",
      }),
    })).get("/ready");

    expect(response.status).toBe(503);
    expect(response.body.data.status).toBe("not_ready");
    expect(response.body.data.checks.mongodb.status).toBe("down");
    expect(response.body.error).toBeNull();
  });

  it("returns a structured 404 error", async () => {
    const response = await request(createApp()).get("/missing");

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      data: null,
      meta: null,
      error: { code: "ROUTE_NOT_FOUND" },
    });
  });

  it("requires a trusted identity for behavior events", async () => {
    const response = await request(createApp())
      .post("/api/v1/recommendations/events")
      .send({ type: "view" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("IDENTITY_REQUIRED");
  });

  it("protects shop staff catalog routes", async () => {
    const response = await request(createApp())
      .post("/api/v1/shop-staff/products")
      .send({});

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("protects product image uploads with shop staff authentication", async () => {
    const response = await request(createApp())
      .post("/api/v1/shop-staff/products/507f1f77bcf86cd799439011/images")
      .attach("image", Buffer.from("image"), {
        filename: "product.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("serves the OpenAPI document and Swagger UI", async () => {
    const [document, ui] = await Promise.all([
      request(createApp()).get("/api-docs.json"),
      request(createApp()).get("/api-docs"),
    ]);

    expect(document.status).toBe(200);
    expect(document.body.openapi).toBe("3.1.0");
    expect(document.body.paths["/ready"]).toBeDefined();
    expect(document.body.paths["/api/v1/checkout"]).toBeDefined();
    expect(
      document.body.paths["/api/v1/admin/orders/{id}/payment-review/resolve"],
    ).toBeDefined();
    expect(document.body.paths["/api/v1/products/{productId}/reviews"]).toBeDefined();
    expect(document.body.paths["/api/v1/vouchers"]).toBeDefined();
    expect(document.body.paths["/api/v1/recommendations/cart-upsell"]).toBeDefined();
    expect(
      document.body.paths["/api/v1/products/{productId}/reviews/me/images"],
    ).toBeDefined();
    expect(document.body.paths["/api/v1/shop-staff/orders/{id}/status"]).toBeDefined();
    expect(
      document.body.paths["/api/v1/shop-staff/products/{id}/images"],
    ).toBeDefined();
    expect(document.body.paths["/api/v1/shop-staff/vouchers"]).toBeDefined();
    expect(document.body.paths["/api/v1/shop-staff/vouchers/{id}"]).toBeDefined();
    expect(document.body.paths["/api/v1/shop-staff/categories/{id}"]).toBeDefined();
    expect(document.body.paths["/api/v1/shop-staff/shippers"]).toBeDefined();
    expect(document.body.paths["/api/v1/admin/users"]).toBeDefined();
    expect(document.body.paths["/api/v1/admin/orders"]).toBeDefined();
    expect(document.body.paths["/api/v1/account/addresses"]).toBeDefined();
    expect(document.body.paths["/api/v1/account/preferences"]).toBeDefined();
    expect(document.body.paths["/api/v1/account/wishlist"]).toBeDefined();
    expect(document.body.paths["/api/v1/shipping/orders/{id}/status"]).toBeDefined();
    expect(
      document.body.paths["/api/v1/admin/orders/{id}/refund-request/resolve"],
    ).toBeDefined();
    expect(ui.status).toBe(200);
    expect(ui.text).toContain("SwaggerUIBundle");
  });

  it("requires a user or guest identity for cart access", async () => {
    const response = await request(createApp()).get("/api/v1/cart");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("does not trust the legacy x-user-id header", async () => {
    const response = await request(createApp())
      .get("/api/v1/cart")
      .set("x-user-id", "spoofed-user");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("protects the current-user endpoint with Clerk authentication", async () => {
    const response = await request(createApp()).get("/api/v1/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("protects account management endpoints with Clerk authentication", async () => {
    const response = await request(createApp()).get("/api/v1/account/wishlist");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("protects review creation with Clerk authentication", async () => {
    const response = await request(createApp())
      .post("/api/v1/products/507f1f77bcf86cd799439011/reviews")
      .send({ rating: 5, body: "Excellent" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("issues a signed guest session", async () => {
    const response = await request(createApp()).post("/api/v1/auth/guest-session");

    expect(response.status).toBe(201);
    expect(response.body.data.sessionId).toEqual(expect.any(String));
    expect(response.body.data.sessionToken).toEqual(expect.any(String));
    expect(response.body.data.expiresAt).toEqual(expect.any(String));
  });

  it("rejects a forged guest session", async () => {
    const response = await request(createApp())
      .get("/api/v1/cart")
      .set("x-session-id", "forged-session");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("GUEST_SESSION_INVALID");
  });

  it("validates checkout input before accessing external services", async () => {
    const response = await request(createApp())
      .post("/api/v1/checkout")
      .set("x-session-id", guestSessionToken)
      .send({ email: "invalid" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("requires an idempotency key before creating checkout", async () => {
    const response = await request(createApp())
      .post("/api/v1/checkout")
      .set("x-session-id", guestSessionToken)
      .send({
        email: "buyer@example.com",
        shippingAddress: {
          fullName: "Test Buyer",
          line1: "1 Test Street",
          city: "Test City",
          state: "Test State",
          postalCode: "10000",
          country: "US",
        },
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("protects shop staff coupon routes with Clerk authentication", async () => {
    const response = await request(createApp())
      .post("/api/v1/shop-staff/coupons")
      .send({
        code: "SAVE20",
        discountType: "percent",
        discountValue: 120,
        startsAt: "2026-06-07T00:00:00.000Z",
        expiresAt: "2026-06-08T00:00:00.000Z",
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("protects the payment review workflow with admin authentication", async () => {
    const response = await request(createApp())
      .post("/api/v1/admin/orders/507f1f77bcf86cd799439011/payment-review/resolve")
      .send({ action: "fulfill", note: "Inventory verified" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("protects order lifecycle updates with shop staff authentication", async () => {
    const response = await request(createApp())
      .patch("/api/v1/shop-staff/orders/507f1f77bcf86cd799439011/status")
      .send({ status: "processing" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("protects shipper status updates with shipper authentication", async () => {
    const response = await request(createApp())
      .patch("/api/v1/shipping/orders/507f1f77bcf86cd799439011/status")
      .send({ status: "shipping" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });
});
