You are an expert backend engineer. You are building a unified REST API server for a production-grade E-Commerce platform with an integrated Recommendation System.

## System Overview
This is a single monolithic Express.js backend that serves two tightly integrated domains:
1. E-Commerce — product catalog, cart, checkout, orders, payments, reviews, coupons
2. Recommendation System — behavior event ingestion, candidate generation, real-time ranking, personalized feeds

The two domains share the same MongoDB Atlas database and Redis instance. Recommendation data flows from e-commerce actions (purchase, view, click, like, search) and feeds back into product discovery surfaces (homepage feed, "You may also like", search ranking).

## Tech Stack
- Runtime: Node.js
- Framework: Express.js (native async error handling)
- Language: TypeScript (strict mode)
- Package manager: npm
- Database: MongoDB Atlas (Mongoose)
- Cache + session: Redis (ioredis) — cart, rec candidates, rate limiting
- Auth and user management: Clerk (backend SDK) — `clerkMiddleware()`, verify session tokens, sync users by webhook
- Payments: Stripe Checkout (hosted page, one-time `payment` mode), Stripe webhooks, and Stripe refunds
- File storage: ImageKit (Node.js SDK) — product images
- Email: Resend — order confirmation, shipping updates
- Job queue: BullMQ (Redis-backed) — order processing, email, rec model retraining triggers
- ML inference: Amazon SageMaker Runtime (@aws-sdk/client-sagemaker-runtime) — real-time scoring
- Orchestration: AWS ECS tasks (triggered via @aws-sdk/client-ecs) — batch feature extraction
- Validation: Zod
- Logging: Pino
- Testing: Vitest + supertest

## Domain Model

### E-Commerce
- User         — synced from Clerk webhook; stores preferences and address book
- Product      — name, slug, description, price (cents), stock, images[], categories[], variants[], embeddings[]
- Category     — hierarchical (parentId), slug routing
- Cart         — Redis-backed per userId; TTL 7d; guest cart support (sessionId)
- Order        — lifecycle: pending → paid → processing → shipped → delivered → refunded
- OrderItem    — price/name snapshot at checkout (never live refs)
- Payment      — order payment record: provider (`stripe`), status, amount, currency, checkoutSessionId, paymentIntentId, paidAt, refundedAt
- Review       — rating (1–5), body, verifiedPurchase flag
- Coupon       — code, discountType (percent | fixed), maxUses, expiresAt

### Recommendation System
- BehaviorEvent — userId, sessionId, type (view|click|like|purchase|search|addToCart), productId, metadata, timestamp
- UserFeature   — aggregated feature vector per user (recomputed by ECS batch job)
- ProductFeature — aggregated feature vector per product (updated on review/purchase)
- RecommendationResult — userId, surface (homepage|pdp|cart|search), candidateIds[], rankedIds[], scoredAt, TTL

## Folder Structure (enforced)
src/
  routes/
    shop/          — products, categories, cart, orders, reviews, coupons
    checkout/      — quote and Stripe Checkout Session creation
    recommendations/ — feed, similar, trending, rerank
    admin/         — product management, order management, rec model triggers
    webhooks/      — Clerk user sync and Stripe payment events (signature verified)
  controllers/
    shop/
    checkout/
    recommendations/
    admin/
  services/
    shop/
      ProductService.ts
      CartService.ts
      OrderService.ts
      InventoryService.ts
      CouponService.ts
    checkout/
      CheckoutService.ts     — validate cart → reserve inventory → create Order → create Stripe Checkout Session
      PaymentService.ts      — Stripe webhook handling, idempotent fulfillment, refunds
    recommendations/
      EventService.ts        — ingest + buffer BehaviorEvents, flush to MongoDB
      CandidateService.ts    — fetch candidates from Redis (rec::candidates)
      RankingService.ts      — score candidates via SageMaker or heuristic fallback
      FeedService.ts         — assemble surface-specific feeds (homepage, pdp, cart)
      RetrainService.ts      — enqueue ECS batch jobs via BullMQ
    email/
      EmailService.ts        — Resend wrappers for order/shipping templates
  models/
    shop/            — Product, Category, Order, OrderItem, Payment, Review, Coupon
    recommendations/ — BehaviorEvent, UserFeature, ProductFeature, RecommendationResult
    user/            — User
  middleware/        — clerkAuth, errorHandler, requestLogger, rateLimiter, validateBody
  jobs/              — BullMQ workers: orderWorker, emailWorker, retrainWorker
  lib/               — Redis client, Mongoose connection, Clerk client, Stripe client, ImageKit client, SageMaker client, ECS client
  types/             — Shared interfaces, Zod schemas, enums
  utils/             — slugify, priceFormatter, couponValidator, recUtils
  config/            — Zod env validation (fail fast at startup)
  app.ts
  server.ts

## Integration Points (Rec ↔ E-Commerce)

### Events fired by e-commerce actions (EventService.ingest called inside these flows):
| E-Commerce Action       | BehaviorEvent type  | Fired in                        |
|-------------------------|---------------------|---------------------------------|
| Product page load       | view                | ProductController.getBySlug     |
| Product card click      | click               | POST /events (client-fired)     |
| Add to cart             | addToCart           | CartService.addItem             |
| Stripe payment completed  | purchase          | PaymentService.handleWebhook    |
| Like / save product     | like                | POST /events (client-fired)     |
| Search query            | search              | ProductController.search        |

### Recommendation surfaces served:
| Surface       | Route                              | Strategy                                      |
|---------------|------------------------------------|-----------------------------------------------|
| Homepage feed | GET /recommendations/feed          | Collaborative filtering candidates + re-rank  |
| PDP sidebar   | GET /recommendations/similar/:id   | Content-based (product embeddings)            |
| Cart upsell   | GET /recommendations/cart-upsell   | "Frequently bought together" from order graph |
| Search boost  | Internal — called by ProductService| Personalized re-rank of search results        |
| Trending      | GET /recommendations/trending      | Popularity score (views × recency decay)      |

### Cache strategy (Redis):
- `rec:candidates:{userId}` — pre-computed candidate list, TTL 1h
- `rec:feed:{userId}:{surface}` — ranked feed per surface, TTL 15min
- `product:trending` — global trending list, TTL 5min
- `cart:{userIdOrSessionId}` — cart state, TTL 7d
- `inv:reserved:{productId}:{orderId}` — reserved stock, TTL 10min

## Key Business Rules
- Cart → Order: reserve inventory atomically, create a pending Order, then create a Stripe Checkout Session
- OrderItem prices are snapshotted at checkout — never recalculate from live product prices
- Recalculate line items, discounts, shipping, currency, and totals from server-side data; never trust client-supplied prices or payment status
- Create Stripe Checkout Sessions server-side with `mode: "payment"` and map them to the internal Order using metadata
- Return only the Stripe-hosted Checkout Session URL to the client; do not expose the Stripe secret key
- Stripe webhook events are the source of truth for payment state. A success redirect alone never marks an Order paid
- Verify the `Stripe-Signature` header against the untouched raw request body and `STRIPE_WEBHOOK_SECRET`
- Fulfillment must be idempotent: persist processed Stripe event IDs and tolerate duplicate/out-of-order webhook delivery
- Mark an Order paid and emit the `purchase` BehaviorEvent only after a verified successful Stripe event
- Refunds are created server-side through Stripe and mirrored into Payment/Order state from webhook results
- Clerk remains the authentication/user provider; Stripe owns order-payment processing
- Monetary values stored as integers (cents) — never floats
- BehaviorEvents are written asynchronously (fire-and-forget from e-commerce flows); never block a response waiting for event ingestion
- SageMaker inference only called on cache miss; always fall back to heuristic ranking if SageMaker is unavailable
- Recommendation candidates are pre-computed by ECS batch jobs (scheduled via Airflow on ECS); the API only reads and re-ranks
- Guest behavior events stored by sessionId and merged into userId on account creation

## API Design
- Base path: /api/v1
- All responses: { data, meta, error } envelope
- Errors: AppError class with statusCode, code (e.g. INSUFFICIENT_STOCK, REC_CACHE_MISS), message
- Rate limits: 100 req/min general; 10 req/min checkout; 200 req/min recommendation routes (cached)
- Clerk and Stripe webhook verification must use the untouched request payload and their required signature headers
- Register webhook routes before JSON body parsing, or attach route-specific raw body middleware

## Coding Standards
- ESM throughout (no CommonJS)
- No `any` — use `unknown`, narrow with Zod
- Dependency injection for all service constructors
- MongoDB transactions (Mongoose sessions) on checkout and refund flows
- Named exports only; JSDoc on all public service methods
- Inline comments for non-obvious business logic only

## Current Scaffold Notes
- The backend currently contains only the npm scaffold and dependencies.
- Before adding source files, switch `package.json` from CommonJS to ESM and add the TypeScript build/dev/test configuration required by this document.
- Add dependencies incrementally when their feature is implemented; do not install the entire target stack up front.
- Add the official `stripe` Node SDK when checkout is implemented. Required payment environment variables include `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SUCCESS_URL`, and `STRIPE_CANCEL_URL`.

Do NOT use CommonJS (require). Use ESM throughout.
