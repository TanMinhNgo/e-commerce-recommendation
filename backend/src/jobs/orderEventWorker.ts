import { Worker } from "bullmq";
import { logger } from "../lib/logger.js";
import type { OrderStatusPublisher } from "../services/realtime/OrderStatusPublisher.js";
import { createBullMqConnectionOptions } from "./bullmq.js";
import {
  ORDER_EVENT_JOB_NAME,
  ORDER_EVENT_QUEUE_NAME,
  type OrderEventJob,
} from "./orderEventQueue.js";
import { backgroundJobsTotal } from "../lib/metrics.js";

export interface OrderEventWorker {
  stop(): Promise<void>;
}

export const runOrderEvent = (
  publisher: Pick<OrderStatusPublisher, "publishDirect">,
  job: OrderEventJob,
): void => {
  publisher.publishDirect(job.recipient, job.event);
};

export const startOrderEventWorker = async (
  publisher: OrderStatusPublisher,
): Promise<OrderEventWorker> => {
  const worker = new Worker<OrderEventJob>(
    ORDER_EVENT_QUEUE_NAME,
    async (job) => {
      if (job.name !== ORDER_EVENT_JOB_NAME) {
        logger.warn({ jobId: job.id, jobName: job.name }, "Ignoring unknown order event job");
        return;
      }
      runOrderEvent(publisher, job.data);
      backgroundJobsTotal.inc({ queue: ORDER_EVENT_QUEUE_NAME, result: "completed" });
    },
    {
      connection: createBullMqConnectionOptions(null),
      concurrency: 10,
    },
  );
  worker.on("failed", (job, error) => {
    backgroundJobsTotal.inc({ queue: ORDER_EVENT_QUEUE_NAME, result: "failed" });
    logger.error({ error, jobId: job?.id }, "Order event delivery failed");
  });
  worker.on("error", (error) => {
    logger.error({ error }, "Order event worker error");
  });
  return { stop: () => worker.close() };
};
