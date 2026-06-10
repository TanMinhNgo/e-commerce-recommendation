import { Queue } from "bullmq";
import { env } from "../config/env.js";
import type { EmailReason } from "../services/notifications/OrderEmailService.js";
import { createBullMqConnectionOptions } from "./bullmq.js";

export interface EmailJob {
  orderId: string;
  reason: EmailReason;
  version: string;
}

export const EMAIL_QUEUE_NAME = "order-emails";
export const EMAIL_JOB_NAME = "send-order-email";

let queue: Queue<EmailJob> | null = null;

const getQueue = (): Queue<EmailJob> => {
  queue ??= new Queue<EmailJob>(EMAIL_QUEUE_NAME, {
    connection: createBullMqConnectionOptions(2),
  });
  return queue;
};

export const enqueueOrderEmail = async (job: EmailJob): Promise<void> => {
  if (!env.EMAIL_QUEUE_ENABLED) {
    return;
  }
  await getQueue().add(EMAIL_JOB_NAME, job, {
    jobId: `${job.reason}-${job.orderId}-${job.version}`.replaceAll(":", "-"),
    attempts: 5,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
  });
};

export const closeEmailQueue = async (): Promise<void> => {
  if (queue) {
    await queue.close();
    queue = null;
  }
};
