# Backend Progress

Last updated: 2026-06-22

## Current Status

The backend builds successfully and includes catalog, cart, coupon, checkout,
orders, Clerk authentication, Stripe webhooks, recommendation fallback, and
Swagger documentation. Socket.IO now pushes committed order status changes to
authenticated user or guest-session rooms. Product images are uploaded to and
deleted from ImageKit with ownership metadata stored on the product. Reviews
support user-owned ImageKit feedback photos, and product variants now flow
through catalog, cart, checkout, order snapshots, and inventory reservations.
Scheduled product/variant sales and scoped order/product/category vouchers are
also calculated server-side and snapshotted into orders.
Resend sends idempotent order and shipping status emails after committed
transitions. Guest carts merge atomically with stock validation in both the
memory and Redis stores.
Recommendations now use cached candidate generation, optional SageMaker
real-time scoring with heuristic fallback, personalized search reranking,
persisted feature/result collections, cart-aware upsells, and scheduled ECS
retraining through BullMQ.
Platform delivery now includes BullMQ order-event and email workers, a
Socket.IO Redis adapter, request correlation IDs, Prometheus metrics,
Stripe webhook and reservation-sweep alert counters/rules, and OpenAPI
validation in backend CI.

Latest verification: TypeScript typecheck passed, production build passed, and
82 automated tests passed. The OpenAPI 3.1 document also passed parser
validation.

## Production Blockers

### Completed

- [x] Prevent paid Stripe sessions from leaving `payment=paid` and
  `order=cancelled`. Late payments move the order to `payment_review`.
- [x] Require `Idempotency-Key` for checkout.
- [x] Persist a per-owner hashed checkout idempotency key.
- [x] Reuse the same Order and Stripe Checkout Session for request retries.
- [x] Pass an idempotency key to Stripe session and temporary coupon creation.
- [x] Keep inventory reserved when a Stripe request has an uncertain outcome.
- [x] Add an expired-reservation worker that verifies Stripe status before
  releasing stock.
- [x] Reuse atomic reservation release logic for Stripe expiration webhooks.
- [x] Add rate limits: general 100/min, checkout 10/min, recommendations
  200/min.
- [x] Support Redis-backed rate-limit counters.
- [x] Add separate liveness and MongoDB/Redis readiness checks.
- [x] Add an admin workflow for late-paid orders in `payment_review`.
- [x] Re-reserve inventory atomically before fulfilling a late-paid order.
- [x] Request idempotent Stripe refunds and finalize them from refund webhooks.
- [x] Move the reservation sweep to a Redis-backed BullMQ job scheduler and worker.

### Still Required Before Production Payments

- [x] Integration tests against MongoDB replica set transactions.
- [x] Integration tests against Redis for atomic cart operations.
- [x] Stripe test-mode integration tests for create, retry, completed, expired,
  delayed, duplicate, and out-of-order webhook delivery.
- [x] Add monitoring and alerts for failed webhooks and reservation sweeps.

## Remaining Functional Backlog

### E-Commerce

- [x] Reviews and server-derived verified-purchase checks.
- [x] Clerk role authorization for customer, shop staff, shipper, and admin.
- [x] Actor-owned fulfillment transitions and shipper assignment.
- [x] Admin approval workflow for shop-requested refunds.
- [x] Product variants and a dedicated inventory service.
- [x] Scheduled product and variant sale pricing.
- [x] Scoped vouchers with atomic checkout usage reservations.
- [x] ImageKit product image upload, metadata persistence, and owned deletion.
- [x] ImageKit review image upload, metadata persistence, and owned deletion.
- [x] Resend order and shipping emails.
- [x] Signed server-issued guest session identifiers across REST and Socket.IO.
- [x] Atomic guest-cart merge.
- [x] Authenticated address-book, preferences, and wishlist CRUD.
- [x] Staff catalog listing including inactive products.
- [x] Active shipper directory search for assignment.
- [x] Category update/delete and voucher management endpoints.
- [x] Admin user and general order search/filter pagination.

### Recommendations

- [x] Redis candidate and feed caches.
- [x] CandidateService and RankingService.
- [x] SageMaker real-time scoring with heuristic fallback.
- [x] Cart upsell recommendations.
- [x] Personalized search reranking.
- [x] UserFeature, ProductFeature, and RecommendationResult models.
- [x] ECS retraining trigger and BullMQ retrain worker.
- [x] Replace shared anonymous behavior identifiers with signed per-guest sessions.

### Platform

- [x] BullMQ order-event and email workers.
- [x] Socket.IO Redis adapter for multi-instance realtime delivery.
- [x] Request correlation IDs and Prometheus metrics.
- [x] Broader service-level coverage for workers and observability.
- [x] MongoDB replica-set and Redis integration coverage in CI.
- [x] Validate the OpenAPI document in CI.

## Verification Commands

```bash
npm run typecheck
npm run build
npm test
```
