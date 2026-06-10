import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    exclude: [
      "node_modules/**",
      "dist/**",
      "src/**/*.integration.test.ts",
    ],
    env: {
      NODE_ENV: "test",
      CART_STORE: "memory",
      RATE_LIMIT_STORE: "memory",
      RECOMMENDATION_CACHE_STORE: "memory",
      RESERVATION_QUEUE_ENABLED: "false",
      RETRAIN_QUEUE_ENABLED: "false",
      ORDER_EVENT_QUEUE_ENABLED: "false",
      EMAIL_QUEUE_ENABLED: "false",
      SOCKET_IO_REDIS_ADAPTER_ENABLED: "false",
    },
    coverage: {
      reporter: ["text", "html"],
    },
  },
});
