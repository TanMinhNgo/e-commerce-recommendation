import cors from "cors";
import express, { type Express } from "express";
import { pinoHttp } from "pino-http";
import { CategoryController } from "./controllers/shop/CategoryController.js";
import { ProductController } from "./controllers/shop/ProductController.js";
import { CartController } from "./controllers/shop/CartController.js";
import { OrderController } from "./controllers/shop/OrderController.js";
import { ReviewController } from "./controllers/shop/ReviewController.js";
import { CheckoutController } from "./controllers/checkout/CheckoutController.js";
import { CouponController } from "./controllers/admin/CouponController.js";
import { AdminOrderController } from "./controllers/admin/AdminOrderController.js";
import { AdminUserController } from "./controllers/admin/AdminUserController.js";
import { ShopStaffOrderController } from "./controllers/shopStaff/ShopStaffOrderController.js";
import { StaffDirectoryController } from "./controllers/shopStaff/StaffDirectoryController.js";
import { ShipperOrderController } from "./controllers/shipping/ShipperOrderController.js";
import { StripeWebhookController } from "./controllers/webhooks/StripeWebhookController.js";
import { ClerkWebhookController } from "./controllers/webhooks/ClerkWebhookController.js";
import { AuthController } from "./controllers/auth/AuthController.js";
import { AccountController } from "./controllers/account/AccountController.js";
import { EventController } from "./controllers/recommendations/EventController.js";
import { RecommendationController } from "./controllers/recommendations/RecommendationController.js";
import { env, isClerkConfigured } from "./config/env.js";
import { logger } from "./lib/logger.js";
import {
  checkReadiness,
  type ReadinessChecker,
} from "./lib/readiness.js";
import { redis } from "./lib/redis.js";
import { metricsRegistry } from "./lib/metrics.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import {
  metricsMiddleware,
  requestIdGenerator,
} from "./middleware/observability.js";
import { createClerkAuthentication } from "./middleware/clerkAuth.js";
import {
  createRateLimiters,
} from "./middleware/rateLimiter.js";
import { createAdminCatalogRouter } from "./routes/admin/catalog.js";
import { createAuthRouter } from "./routes/auth/index.js";
import { createAccountRouter } from "./routes/account/index.js";
import { createCheckoutRouter } from "./routes/checkout/index.js";
import { createDocsRouter } from "./routes/docs.js";
import { createRecommendationRouter } from "./routes/recommendations/index.js";
import { createShopStaffRouter } from "./routes/shopStaff/index.js";
import { createShippingRouter } from "./routes/shipping/index.js";
import { createCartRouter } from "./routes/shop/cart.js";
import { createCategoryRouter } from "./routes/shop/categories.js";
import { createOrderRouter } from "./routes/shop/orders.js";
import { createProductRouter } from "./routes/shop/products.js";
import { createVoucherRouter } from "./routes/shop/vouchers.js";
import { createStripeWebhookRouter } from "./routes/webhooks/stripe.js";
import { createClerkWebhookRouter } from "./routes/webhooks/clerk.js";
import { CheckoutService } from "./services/checkout/CheckoutService.js";
import { PaymentService } from "./services/checkout/PaymentService.js";
import { EventService } from "./services/recommendations/EventService.js";
import { FeedService } from "./services/recommendations/FeedService.js";
import { CandidateService } from "./services/recommendations/CandidateService.js";
import { RankingService } from "./services/recommendations/RankingService.js";
import { ScoringService } from "./services/recommendations/ScoringService.js";
import { SearchRerankingService } from "./services/recommendations/SearchRerankingService.js";
import { FeatureService } from "./services/recommendations/FeatureService.js";
import {
  MemoryRecommendationCache,
  RedisRecommendationCache,
} from "./services/recommendations/RecommendationCache.js";
import { CartService } from "./services/shop/CartService.js";
import { CouponService } from "./services/shop/CouponService.js";
import { CategoryService } from "./services/shop/CategoryService.js";
import { MemoryCartStore, RedisCartStore } from "./services/shop/cartStores.js";
import { OrderService } from "./services/shop/OrderService.js";
import { ProductService } from "./services/shop/ProductService.js";
import { ProductImageService } from "./services/shop/ProductImageService.js";
import { ReviewService } from "./services/shop/ReviewService.js";
import { ReviewImageService } from "./services/shop/ReviewImageService.js";
import { UserService } from "./services/user/UserService.js";
import { AccountService } from "./services/account/AccountService.js";
import { InventoryReservationService } from "./services/shop/InventoryReservationService.js";
import { AdminOrderService } from "./services/admin/AdminOrderService.js";
import { ShopStaffOrderService } from "./services/shopStaff/ShopStaffOrderService.js";
import { ShipperOrderService } from "./services/shipping/ShipperOrderService.js";
import { guestSessionService } from "./services/auth/GuestSessionService.js";
import { sendSuccess } from "./utils/response.js";
import {
  orderStatusPublisher as defaultOrderStatusPublisher,
  type OrderStatusPublisher,
} from "./services/realtime/OrderStatusPublisher.js";

type AppDependencies = {
  readinessChecker?: ReadinessChecker;
  orderStatusPublisher?: OrderStatusPublisher;
};

export const createApp = ({
  readinessChecker = checkReadiness,
  orderStatusPublisher = defaultOrderStatusPublisher,
}: AppDependencies = {}): Express => {
  const app = express();
  const rateLimiters = createRateLimiters();

  app.disable("x-powered-by");
  app.use(cors({ origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()) }));
  app.use(pinoHttp({ logger, genReqId: requestIdGenerator }));
  if (env.METRICS_ENABLED) {
    app.use(metricsMiddleware);
  }

  const productImageService = new ProductImageService();
  const categoryService = new CategoryService();
  const eventService = new EventService();
  const cartStore = env.CART_STORE === "redis" ? new RedisCartStore(redis) : new MemoryCartStore();
  const cartService = new CartService(cartStore, eventService);
  const recommendationCache =
    env.RECOMMENDATION_CACHE_STORE === "redis"
      ? new RedisRecommendationCache(redis)
      : new MemoryRecommendationCache();
  const featureService = new FeatureService();
  const candidateService = new CandidateService(
    recommendationCache,
    undefined,
    undefined,
    featureService,
  );
  const rankingService = new RankingService();
  const scoringService = new ScoringService(rankingService);
  const productService = new ProductService(
    undefined,
    new SearchRerankingService(featureService, scoringService),
  );
  const feedService = new FeedService(
    candidateService,
    scoringService,
    recommendationCache,
    cartService,
  );
  const couponService = new CouponService();
  const checkoutService = new CheckoutService(cartService, couponService);
  const orderService = new OrderService();
  const reviewService = new ReviewService();
  const reviewImageService = new ReviewImageService();
  const reservationService = new InventoryReservationService(
    undefined,
    undefined,
    undefined,
    undefined,
    orderStatusPublisher,
  );
  const paymentService = new PaymentService(
    eventService,
    reservationService,
    undefined,
    undefined,
    orderStatusPublisher,
  );
  const userService = new UserService();
  const accountService = new AccountService();
  const productController = new ProductController(
    productService,
    eventService,
    productImageService,
  );
  const categoryController = new CategoryController(categoryService);
  const cartController = new CartController(cartService);
  const checkoutController = new CheckoutController(checkoutService);
  const orderController = new OrderController(orderService);
  const reviewController = new ReviewController(reviewService, reviewImageService);
  const couponController = new CouponController(couponService);
  const adminOrderController = new AdminOrderController(
    new AdminOrderService(
      eventService,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      orderStatusPublisher,
    ),
  );
  const adminUserController = new AdminUserController(userService);
  const shopStaffOrderController = new ShopStaffOrderController(
    new ShopStaffOrderService(undefined, undefined, orderStatusPublisher),
  );
  const staffDirectoryController = new StaffDirectoryController(userService);
  const shipperOrderController = new ShipperOrderController(
    new ShipperOrderService(undefined, orderStatusPublisher),
  );
  const stripeWebhookController = new StripeWebhookController(paymentService);
  const clerkWebhookController = new ClerkWebhookController(userService);
  const authController = new AuthController(
    userService,
    cartService,
    guestSessionService,
  );
  const accountController = new AccountController(accountService);
  const eventController = new EventController(eventService);
  const recommendationController = new RecommendationController(feedService);

  app.use("/api/v1/webhooks/stripe", createStripeWebhookRouter(stripeWebhookController));

  app.use("/api/v1/webhooks/clerk", createClerkWebhookRouter(clerkWebhookController));

  const clerkAuthentication = createClerkAuthentication();
  if (clerkAuthentication) {
    app.use(clerkAuthentication);
  } else if (env.NODE_ENV !== "test") {
    logger.warn("Clerk is not configured; authenticated endpoints will return 503");
  }

  app.use(express.json({ limit: "1mb" }));
  app.use(createDocsRouter());
  app.get("/health", (_request, response) => {
    sendSuccess(response, { status: "ok", timestamp: new Date().toISOString() });
  });
  app.get("/ready", async (_request, response) => {
    const readiness = await readinessChecker();
    sendSuccess(response, readiness, null, readiness.status === "ready" ? 200 : 503);
  });
  if (env.METRICS_ENABLED) {
    app.get("/metrics", async (_request, response) => {
      response.setHeader("content-type", metricsRegistry.contentType);
      response.send(await metricsRegistry.metrics());
    });
  }
  
  app.use("/api/v1", rateLimiters.general);
  app.use("/api/v1/products", createProductRouter(productController, reviewController));
  app.use("/api/v1/categories", createCategoryRouter(categoryController));
  app.use("/api/v1/vouchers", createVoucherRouter(couponController));
  app.use("/api/v1/cart", createCartRouter(cartController));
  app.use("/api/v1/checkout", rateLimiters.checkout, createCheckoutRouter(checkoutController));
  app.use("/api/v1/orders", createOrderRouter(orderController));
  app.use("/api/v1/auth", createAuthRouter(authController));
  app.use("/api/v1/account", createAccountRouter(accountController));
  app.use(
    "/api/v1/recommendations",
    rateLimiters.recommendations,
    createRecommendationRouter(recommendationController, eventController),
  );
  app.use(
    "/api/v1/admin",
    createAdminCatalogRouter(adminOrderController, adminUserController),
  );
  app.use(
    "/api/v1/shop-staff",
    createShopStaffRouter(
      productController,
      categoryController,
      couponController,
      shopStaffOrderController,
      staffDirectoryController,
    ),
  );
  app.use("/api/v1/shipping", createShippingRouter(shipperOrderController));
  app.use(notFound);
  app.use(errorHandler);

  return app;
};
