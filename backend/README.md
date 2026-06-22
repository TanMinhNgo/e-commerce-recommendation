# E-Commerce Recommendation API

Express 5 + TypeScript backend for the shop catalog and recommendation surfaces.

## Run locally

```bash
copy .env.example .env
npm run dev
npm run seed
```

MongoDB must be available at `MONGODB_URI`. The default API URL is
`http://localhost:4000`.

Interactive Swagger documentation is available at `http://localhost:4000/api-docs`.
The raw OpenAPI 3.1 document is available at `/api-docs.json`.
Use `/health` for process liveness and `/ready` for MongoDB/Redis readiness.

Cart storage defaults to in-memory development mode. Set `CART_STORE=redis` and
`REDIS_URL` to enable the production Redis-backed cart with a seven-day TTL.
Stripe Checkout requires `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
`STRIPE_SUCCESS_URL`, and `STRIPE_CANCEL_URL`.
ImageKit product uploads require `IMAGEKIT_PRIVATE_KEY`. Assets are stored under
`IMAGEKIT_PRODUCT_FOLDER` (default `/products`). `IMAGEKIT_PUBLIC_KEY` and
`IMAGEKIT_URL_ENDPOINT` are validated for client configuration and URL
generation. Never expose `IMAGEKIT_PRIVATE_KEY` to the frontend.
Review photos use the same server-side ImageKit client and are stored under
`IMAGEKIT_REVIEW_FOLDER` (default `/reviews`).
Transactional order emails require `RESEND_API_KEY` and a verified
`RESEND_FROM_EMAIL`. `RESEND_REPLY_TO` is optional. `FRONTEND_ORDER_URL` is the
base URL used by links in those emails.
`POST /api/v1/checkout` also requires an `Idempotency-Key` header of 16-128
characters. Reuse the same key when retrying the same checkout attempt.

Rate limiting defaults to process memory. Set `RATE_LIMIT_STORE=redis` in
multi-instance environments. BullMQ sweeps expired inventory reservations at
`RESERVATION_SWEEP_INTERVAL_MS`; set `RESERVATION_QUEUE_ENABLED=false` only for
processes that should not schedule or consume reservation jobs.

Set `ORDER_EVENT_QUEUE_ENABLED=true` and `EMAIL_QUEUE_ENABLED=true` to deliver
post-commit realtime updates and Resend emails through retryable BullMQ workers.
Both options require Redis; the email worker also requires `RESEND_API_KEY`.

Set `SOCKET_IO_REDIS_ADAPTER_ENABLED=true` on every API instance to broadcast
rooms across instances. The load balancer must still use sticky sessions for
Socket.IO connections. The adapter uses dedicated Redis publisher/subscriber
connections and closes them during graceful shutdown.

Every HTTP response includes `x-request-id`; a valid caller-provided ID is
preserved and added to structured request logs. `GET /metrics` exposes
Prometheus process, HTTP latency/request, and background-job metrics when
`METRICS_ENABLED=true`. Restrict this endpoint at the ingress or private
network boundary in production.

Stripe webhook processing and expired-reservation sweeps expose dedicated
Prometheus counters: `ecommerce_stripe_webhooks_total{event_type,result}`,
`ecommerce_reservation_sweeps_total{result}`, and
`ecommerce_reservation_sweep_released_total`. Load
`monitoring/prometheus-alerts.yml` into Prometheus Alertmanager rules to alert
on failed Stripe webhooks, failed reservation sweeps, or sweeps that stop
completing.

SageMaker scoring is enabled when `SAGEMAKER_ENDPOINT_NAME` is set. Requests
use `AWS_REGION` and fall back to heuristic ranking after
`SAGEMAKER_TIMEOUT_MS` or any endpoint error. Recommendation results expire
after `RECOMMENDATION_RESULT_TTL_DAYS`.

Set `RETRAIN_QUEUE_ENABLED=true` on the worker process to materialize user and
product features and launch an ECS Fargate training task every
`RETRAIN_INTERVAL_MS`. Configure `ECS_CLUSTER`, `ECS_TASK_DEFINITION`,
`ECS_CONTAINER_NAME`, `ECS_SUBNETS`, and optional `ECS_SECURITY_GROUPS`.

Clerk authentication requires `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and
`CLERK_AUTHORIZED_PARTIES`. Configure a Clerk webhook for
`user.created`, `user.updated`, and `user.deleted`, point it to
`/api/v1/webhooks/clerk`, then set `CLERK_WEBHOOK_SIGNING_SECRET`.

Authenticated requests use `Authorization: Bearer <Clerk session token>`.
The API deliberately ignores `x-user-id`. Guest clients first call
`POST /api/v1/auth/guest-session`, persist the returned `sessionToken`, and send
that signed token as `x-session-id`. Arbitrary client-generated session ids are
rejected.

## Commands

```bash
npm run typecheck
npm run build
npm run validate:openapi
npm test
npm run test:integration
npm run ci
npm run ci:full
npm start
```

## Implemented endpoints

- `GET /health`
- `GET /ready`
- `GET /api/v1/products`
- `GET /api/v1/products/:slug`
- `GET /api/v1/products/:productId/reviews`
- `POST /api/v1/products/:productId/reviews`
- `PATCH /api/v1/products/:productId/reviews/me`
- `DELETE /api/v1/products/:productId/reviews/me`
- `POST /api/v1/products/:productId/reviews/me/images`
- `DELETE /api/v1/products/:productId/reviews/me/images/:fileId`
- `GET /api/v1/categories`
- `GET /api/v1/vouchers`
- `GET /api/v1/cart`
- `POST /api/v1/cart/items`
- `PATCH /api/v1/cart/items/:productId`
- `DELETE /api/v1/cart`
- `POST /api/v1/checkout/quote`
- `POST /api/v1/checkout`
- `GET /api/v1/orders`
- `GET /api/v1/orders/:id`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/guest-session`
- `POST /api/v1/auth/merge-guest-cart`
- `POST /api/v1/recommendations/events`
- `GET /api/v1/recommendations/feed`
- `GET /api/v1/recommendations/trending`
- `GET /api/v1/recommendations/similar/:id`
- `GET /api/v1/recommendations/cart-upsell`
- `POST /api/v1/shop-staff/products`
- `PATCH /api/v1/shop-staff/products/:id`
- `DELETE /api/v1/shop-staff/products/:id`
- `POST /api/v1/shop-staff/products/:id/images`
- `DELETE /api/v1/shop-staff/products/:id/images/:fileId`
- `POST /api/v1/shop-staff/categories`
- `POST /api/v1/shop-staff/coupons`
- `POST /api/v1/shop-staff/vouchers`
- `GET /api/v1/shop-staff/orders`
- `PATCH /api/v1/shop-staff/orders/:id/status`
- `PATCH /api/v1/shop-staff/orders/:id/shipper`
- `POST /api/v1/shop-staff/orders/:id/refund-request`
- `GET /api/v1/shipping/orders`
- `PATCH /api/v1/shipping/orders/:id/status`
- `PATCH /api/v1/admin/users/:clerkId/role`
- `GET /api/v1/admin/orders/payment-review`
- `POST /api/v1/admin/orders/:id/payment-review/resolve`
- `GET /api/v1/admin/orders/refund-requests`
- `POST /api/v1/admin/orders/:id/refund-request/resolve`
- `POST /api/v1/webhooks/stripe`
- `POST /api/v1/webhooks/clerk`

Role-protected routes use Clerk bearer tokens and the synchronized local role:
`customer`, `shop_staff`, `shipper`, or `admin`. Shop Staff owns catalog and
fulfillment preparation. Shippers can only update orders assigned to their
Clerk user id. Admin owns role changes, payment review, and refund approval.

Bootstrap the first admin by setting Clerk `public_metadata.role` to `admin`
and replaying a `user.updated` webhook. Subsequent role changes use
`PATCH /api/v1/admin/users/:clerkId/role`, which updates both Clerk metadata and
the local user projection.

The fulfillment lifecycle is:

```text
pending -> paid -> processing -> ready_for_pickup -> shipping
                                                   -> delivered
                                                   -> delivery_failed -> shipping
```

Shop Staff can request a refund before pickup:

```text
paid|processing|ready_for_pickup -> refund_requested
refund_requested -> previous status        (admin rejects)
refund_requested -> refund_pending -> refunded  (admin approves + Stripe)
```

## Product images

Shop Staff uploads one image at a time as multipart field `image`:

```http
POST /api/v1/shop-staff/products/:id/images
Authorization: Bearer <Clerk token>
Content-Type: multipart/form-data
```

Accepted formats are JPEG, PNG, WebP, and AVIF, with a 5 MB limit and a maximum
of 12 images per product. Product creation and update do not accept arbitrary
image URLs. Image responses contain ImageKit metadata:

```json
{
  "fileId": "imagekit-file-id",
  "name": "shoe_abc.png",
  "url": "https://ik.imagekit.io/example/shoe_abc.png",
  "thumbnailUrl": "https://ik.imagekit.io/example/tr:n-thumb/shoe_abc.png",
  "width": 1200,
  "height": 1200
}
```

Deleting an image verifies that its `fileId` belongs to the product before
removing the ImageKit asset. Existing databases that stored `images` as string
URLs need a data migration before using this schema.

Authenticated users can attach up to 6 feedback images after creating their
review. Upload one image at a time using multipart field `image` at
`POST /api/v1/products/:productId/reviews/me/images`. Deleting the review also
deletes its ImageKit assets.

## Product variants

Shop Staff may create up to 100 variants per product. Each variant has a
product-local unique `sku`, display `name`, string `attributes`, price in cents,
stock, and active state:

```json
{
  "variants": [
    {
      "sku": "SHOE-BLK-42",
      "name": "Black / 42",
      "attributes": { "color": "Black", "size": "42" },
      "price": 12900,
      "stock": 8,
      "isActive": true
    }
  ]
}
```

For variant products, product-level `price` is the lowest sellable variant
price and product-level `stock` is the sum of active variant stock. Cart
add/update requests must include `variantId`; checkout snapshots the variant
name, SKU, attributes, and price into the order. Inventory reservation and
release update both variant stock and the synchronized product total.
Existing variant SKUs are stable identifiers and cannot be removed or renamed;
set `isActive` to `false` instead so pending orders can still release reserved
inventory safely.

## Scheduled sales

Products without variants can define a scheduled sale:

```json
{
  "sale": {
    "price": 9900,
    "startsAt": "2026-06-10T00:00:00.000Z",
    "endsAt": "2026-06-20T00:00:00.000Z"
  }
}
```

Variant products configure the same `sale` object on each variant. Catalog and
cart responses expose `originalPrice`, `effectivePrice`, `isOnSale`, and
`discountPercent`. Checkout calculates the active price on the server and
snapshots both original and sale pricing into the order. Send `"sale": null`
to clear a scheduled sale.

## Vouchers

`Coupon` remains the persistence model for backward compatibility, while the
public API uses voucher terminology. Shop Staff creates vouchers with
`POST /api/v1/shop-staff/vouchers`; clients list active vouchers with
`GET /api/v1/vouchers` and submit `voucherCode` during quote or checkout.
The legacy `couponCode` field and `/shop-staff/coupons` route remain supported.

Voucher scopes are:

- `order`: discount the full sale-adjusted subtotal.
- `products`: discount only cart lines matching `productIds`.
- `categories`: discount only cart lines matching `categoryIds`.

Percent and fixed discounts, minimum order amount, maximum discount, global
usage limit, active period, and activation state are supported. Voucher usage
is reserved atomically with checkout and restored when an unpaid reservation
is cancelled.

## Order emails

Resend sends idempotent transactional emails after committed order transitions:
order received, payment confirmation/review, shop confirmation, pickup
readiness, shipper assignment, shipping, delivery, delivery failure, checkout
expiration, and refund updates. Provider failures are logged and do not roll
back payment or fulfillment state.

The current implementation sends directly after commit. A durable BullMQ email
outbox remains appropriate for guaranteed retries in a multi-instance
production deployment.

## Atomic guest cart merge

`POST /api/v1/auth/merge-guest-cart` combines lines by
`(productId, variantId)`. Redis performs read, stock-limit validation, target
write, TTL refresh, and guest-cart deletion in one Lua script. The in-memory
development store follows the same all-or-nothing contract.

If a combined quantity exceeds current stock, the API returns
`CART_MERGE_STOCK_CONFLICT` and leaves both carts unchanged.

## Recommendation pipeline

Recommendations use separate candidate generation and scoring stages.
Candidate signals include recent user or signed-guest behavior, shared
categories/tags, popularity, recency, and active sales. SageMaker real-time
scoring is used when configured, with automatic heuristic fallback. Ranked
responses include a `recommendation` object with the score and explanation
reasons.

Feed, trending, similar-product, and cart-upsell responses are cached using
`RECOMMENDATION_CACHE_STORE`. Use `memory` for local development or `redis` for
shared multi-instance caches. Candidate and feed TTLs are controlled by
`RECOMMENDATION_CANDIDATE_TTL_SECONDS` and
`RECOMMENDATION_FEED_TTL_SECONDS`.

`GET /api/v1/recommendations/cart-upsell` requires a Clerk session or signed
guest session and excludes products already present in the cart.

Product searches from authenticated users and signed guests rerank up to the
first 100 matching candidates using the same scoring pipeline. `UserFeature`,
`ProductFeature`, and expiring `RecommendationResult` documents provide the
online/offline feature and audit trail. The optional BullMQ retraining worker
refreshes those features before starting the configured ECS task.

All responses use:

```json
{
  "data": {},
  "meta": null,
  "error": null
}
```

## Realtime order status

Socket.IO runs on the same host and port as the REST API. It emits
`order:status` after a committed order transition, including payment
confirmation, shop confirmation, shipping, delivery, checkout expiration, and
refund updates.

Authenticated users connect with a Clerk session token:

```ts
import { io } from "socket.io-client";

const socket = io(import.meta.env.VITE_API_URL, {
  auth: { token: await getToken() },
});

socket.on("orders:connected", () => {
  // Refetch active order queries once after connect/reconnect.
});

socket.on("order:status", (event) => {
  // Update or invalidate the matching order query by event.orderId.
});
```

Guest checkout clients use the signed `sessionToken` sent as `x-session-id` to
the REST API:

```ts
const socket = io(import.meta.env.VITE_API_URL, {
  auth: { guestSessionToken: sessionToken },
});
```

The server assigns sockets to owner rooms; clients cannot choose arbitrary
order rooms. Socket.IO delivery is not a durable event log, so reconnect should
trigger one REST refetch. Multi-instance deployments must add the Socket.IO
Redis adapter so rooms and broadcasts span all API instances.
