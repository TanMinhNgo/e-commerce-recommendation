import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.integration.test.ts"],
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      RESERVATION_QUEUE_ENABLED: "false",
      RETRAIN_QUEUE_ENABLED: "false",
      ORDER_EVENT_QUEUE_ENABLED: "false",
      EMAIL_QUEUE_ENABLED: "false",
      SOCKET_IO_REDIS_ADAPTER_ENABLED: "false",
    },
  },
});
