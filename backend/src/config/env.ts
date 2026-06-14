import "dotenv/config";
import { z } from "zod";

const optionalString = (schema: z.ZodString) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const booleanString = z.preprocess(
  (value) => {
    if (typeof value !== "string") {
      return value;
    }
    return value.toLowerCase() === "true";
  },
  z.boolean(),
);

const developmentGuestSessionSecret = "development-guest-session-secret-change-me";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z
    .string()
    .min(1)
    .default("mongodb://127.0.0.1:27017/ecommerce_recommendation"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  CART_STORE: z.enum(["memory", "redis"]).default("memory"),
  REDIS_URL: z.string().url().default("redis://127.0.0.1:6379"),
  STRIPE_SECRET_KEY: optionalString(z.string().min(1)),
  STRIPE_WEBHOOK_SECRET: optionalString(z.string().min(1)),
  STRIPE_SUCCESS_URL: z
    .string()
    .url()
    .default("http://localhost:5173/checkout/success?session_id={CHECKOUT_SESSION_ID}"),
  STRIPE_CANCEL_URL: z
    .string()
    .url()
    .default("http://localhost:5173/checkout/cancel"),
  CLERK_PUBLISHABLE_KEY: optionalString(z.string().startsWith("pk_")),
  CLERK_SECRET_KEY: optionalString(z.string().startsWith("sk_")),
  CLERK_WEBHOOK_SIGNING_SECRET: optionalString(z.string().startsWith("whsec_")),
  CLERK_AUTHORIZED_PARTIES: z.string().default("http://localhost:5173"),
  GUEST_SESSION_SECRET: z
    .string()
    .min(32)
    .default(developmentGuestSessionSecret),
  GUEST_SESSION_TTL_SECONDS: z.coerce.number().int().min(3600).default(2592000),
  IMAGEKIT_PRIVATE_KEY: optionalString(z.string().min(1)),
  IMAGEKIT_PUBLIC_KEY: optionalString(z.string().min(1)),
  IMAGEKIT_URL_ENDPOINT: optionalString(z.string().url()),
  IMAGEKIT_PRODUCT_FOLDER: z.string().trim().min(1).default("/products"),
  IMAGEKIT_REVIEW_FOLDER: z.string().trim().min(1).default("/reviews"),
  RESEND_API_KEY: optionalString(z.string().startsWith("re_")),
  RESEND_FROM_EMAIL: z.string().trim().min(3).default("Shop <orders@resend.dev>"),
  RESEND_REPLY_TO: optionalString(z.string().email()),
  FRONTEND_ORDER_URL: z.string().url().default("http://localhost:5173/orders"),
  RATE_LIMIT_STORE: z.enum(["memory", "redis"]).default("memory"),
  RECOMMENDATION_CACHE_STORE: z.enum(["memory", "redis"]).default("memory"),
  RECOMMENDATION_CANDIDATE_TTL_SECONDS: z.coerce.number().int().min(10).default(120),
  RECOMMENDATION_FEED_TTL_SECONDS: z.coerce.number().int().min(10).default(60),
  RECOMMENDATION_RESULT_TTL_DAYS: z.coerce.number().int().min(1).default(30),
  AWS_REGION: z.string().trim().min(1).default("us-east-1"),
  SAGEMAKER_ENDPOINT_NAME: optionalString(z.string().trim().min(1)),
  SAGEMAKER_MODEL_VERSION: z.string().trim().min(1).default("heuristic-v1"),
  SAGEMAKER_TIMEOUT_MS: z.coerce.number().int().min(100).default(1500),
  RETRAIN_QUEUE_ENABLED: booleanString.default(false),
  RETRAIN_INTERVAL_MS: z.coerce.number().int().min(60000).default(86400000),
  ECS_CLUSTER: optionalString(z.string().trim().min(1)),
  ECS_TASK_DEFINITION: optionalString(z.string().trim().min(1)),
  ECS_CONTAINER_NAME: optionalString(z.string().trim().min(1)),
  ECS_SUBNETS: z.string().default(""),
  ECS_SECURITY_GROUPS: z.string().default(""),
  ECS_ASSIGN_PUBLIC_IP: booleanString.default(false),
  ORDER_EVENT_QUEUE_ENABLED: booleanString.default(false),
  EMAIL_QUEUE_ENABLED: booleanString.default(false),
  SOCKET_IO_REDIS_ADAPTER_ENABLED: booleanString.default(false),
  METRICS_ENABLED: booleanString.default(true),
  RESERVATION_QUEUE_ENABLED: booleanString.default(true),
  RESERVATION_SWEEP_INTERVAL_MS: z.coerce.number().int().min(10000).default(60000),
}).superRefine((value, context) => {
  if (
    value.NODE_ENV === "production" &&
    value.GUEST_SESSION_SECRET === developmentGuestSessionSecret
  ) {
    context.addIssue({
      code: "custom",
      path: ["GUEST_SESSION_SECRET"],
      message: "GUEST_SESSION_SECRET must be explicitly configured in production",
    });
  }
  if (value.RETRAIN_QUEUE_ENABLED) {
    const required = [
      ["ECS_CLUSTER", value.ECS_CLUSTER],
      ["ECS_TASK_DEFINITION", value.ECS_TASK_DEFINITION],
      ["ECS_CONTAINER_NAME", value.ECS_CONTAINER_NAME],
      ["ECS_SUBNETS", value.ECS_SUBNETS],
    ] as const;
    for (const [key, configuredValue] of required) {
      if (!configuredValue) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: `${key} is required when RETRAIN_QUEUE_ENABLED=true`,
        });
      }
    }
  }
  if (value.EMAIL_QUEUE_ENABLED && !value.RESEND_API_KEY) {
    context.addIssue({
      code: "custom",
      path: ["RESEND_API_KEY"],
      message: "RESEND_API_KEY is required when EMAIL_QUEUE_ENABLED=true",
    });
  }
});

export const env = envSchema.parse(process.env);

export const isClerkConfigured = Boolean(
  env.CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY,
);
