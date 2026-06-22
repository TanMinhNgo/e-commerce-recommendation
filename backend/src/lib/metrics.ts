import {
  Counter,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from "prom-client";

export const metricsRegistry = new Registry();

collectDefaultMetrics({
  prefix: "ecommerce_",
  register: metricsRegistry,
});

export const httpRequestsTotal = new Counter({
  name: "ecommerce_http_requests_total",
  help: "Total HTTP requests handled by the API",
  labelNames: ["method", "route", "status_code"] as const,
  registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new Histogram({
  name: "ecommerce_http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegistry],
});

export const backgroundJobsTotal = new Counter({
  name: "ecommerce_background_jobs_total",
  help: "Total background jobs by queue and result",
  labelNames: ["queue", "result"] as const,
  registers: [metricsRegistry],
});

export const stripeWebhooksTotal = new Counter({
  name: "ecommerce_stripe_webhooks_total",
  help: "Total Stripe webhooks by event type and processing result",
  labelNames: ["event_type", "result"] as const,
  registers: [metricsRegistry],
});

export const reservationSweepsTotal = new Counter({
  name: "ecommerce_reservation_sweeps_total",
  help: "Total expired-reservation sweeps by result",
  labelNames: ["result"] as const,
  registers: [metricsRegistry],
});

export const reservationSweepReleasedTotal = new Counter({
  name: "ecommerce_reservation_sweep_released_total",
  help: "Total inventory reservations released by expired-reservation sweeps",
  registers: [metricsRegistry],
});
