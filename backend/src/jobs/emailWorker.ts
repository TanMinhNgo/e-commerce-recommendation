import { Worker } from "bullmq";
import { logger } from "../lib/logger.js";
import { Order } from "../models/shop/Order.js";
import { OrderEmailService } from "../services/notifications/OrderEmailService.js";
import { createBullMqConnectionOptions } from "./bullmq.js";
import {
  EMAIL_JOB_NAME,
  EMAIL_QUEUE_NAME,
  type EmailJob,
} from "./emailQueue.js";
import { backgroundJobsTotal } from "../lib/metrics.js";

export interface EmailWorker {
  stop(): Promise<void>;
}

interface EmailJobService {
  sendByOrderId(orderId: string, reason: EmailJob["reason"]): Promise<string>;
}

class QueuedOrderEmailService implements EmailJobService {
  public constructor(
    private readonly emailService = new OrderEmailService(),
    private readonly orderModel = Order,
  ) {}

  public async sendByOrderId(
    orderId: string,
    reason: EmailJob["reason"],
  ): Promise<string> {
    const order = await this.orderModel.findById(orderId).exec();
    if (!order) {
      throw new Error(`Order ${orderId} no longer exists`);
    }
    return this.emailService.send(order, reason);
  }
}

export const runEmailJob = (
  service: EmailJobService,
  job: EmailJob,
): Promise<string> => service.sendByOrderId(job.orderId, job.reason);

export const startEmailWorker = async (): Promise<EmailWorker> => {
  const service = new QueuedOrderEmailService();
  const worker = new Worker<EmailJob>(
    EMAIL_QUEUE_NAME,
    async (job) => {
      if (job.name !== EMAIL_JOB_NAME) {
        logger.warn({ jobId: job.id, jobName: job.name }, "Ignoring unknown email job");
        return;
      }
      await runEmailJob(service, job.data);
      backgroundJobsTotal.inc({ queue: EMAIL_QUEUE_NAME, result: "completed" });
    },
    {
      connection: createBullMqConnectionOptions(null),
      concurrency: 5,
    },
  );
  worker.on("failed", (job, error) => {
    backgroundJobsTotal.inc({ queue: EMAIL_QUEUE_NAME, result: "failed" });
    logger.error({ error, jobId: job?.id }, "Order email job failed");
  });
  worker.on("error", (error) => {
    logger.error({ error }, "Order email worker error");
  });
  return { stop: () => worker.close() };
};
