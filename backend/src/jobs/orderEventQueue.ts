import { Queue } from "bullmq";
import { env } from "../config/env.js";
import type {
  OrderStatusEvent,
  OrderStatusRecipient,
} from "../types/realtime.js";
import { createBullMqConnectionOptions } from "./bullmq.js";

export interface OrderEventJob {
  recipient: OrderStatusRecipient;
  event: OrderStatusEvent;
}

export const ORDER_EVENT_QUEUE_NAME = "order-events";
export const ORDER_EVENT_JOB_NAME = "publish-order-status";

let queue: Queue<OrderEventJob> | null = null;

const getQueue = (): Queue<OrderEventJob> => {
  queue ??= new Queue<OrderEventJob>(ORDER_EVENT_QUEUE_NAME, {
    connection: createBullMqConnectionOptions(2),
  });
  return queue;
};

export const enqueueOrderEvent = async (job: OrderEventJob): Promise<void> => {
  if (!env.ORDER_EVENT_QUEUE_ENABLED) {
    return;
  }
  await getQueue().add(ORDER_EVENT_JOB_NAME, job, {
    jobId: [
      job.event.orderId,
      job.event.status,
      job.event.reason,
      job.event.occurredAt,
    ].join(":").replaceAll(":", "-"),
    attempts: 5,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
  });
};

export const closeOrderEventQueue = async (): Promise<void> => {
  if (queue) {
    await queue.close();
    queue = null;
  }
};
