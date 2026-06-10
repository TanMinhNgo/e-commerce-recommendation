import { Queue, Worker } from "bullmq";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";
import { RetrainingService } from "../services/recommendations/RetrainingService.js";
import { createBullMqConnectionOptions } from "./bullmq.js";
import { backgroundJobsTotal } from "../lib/metrics.js";

export interface RetrainingWorker {
  stop(): Promise<void>;
}

type RetrainingJobService = Pick<RetrainingService, "trigger">;

const QUEUE_NAME = "recommendation-retraining";
const JOB_NAME = "trigger-recommendation-retraining";
const SCHEDULER_ID = "recommendation-retraining-schedule";

export const runRetraining = async (service: RetrainingJobService) =>
  service.trigger();

export const startRetrainingWorker = async (): Promise<RetrainingWorker> => {
  const service = new RetrainingService();
  const queue = new Queue(QUEUE_NAME, {
    connection: createBullMqConnectionOptions(2),
  });
  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      if (job.name !== JOB_NAME) {
        logger.warn({ jobId: job.id, jobName: job.name }, "Ignoring unknown retraining job");
        return;
      }
      const result = await runRetraining(service);
      backgroundJobsTotal.inc({ queue: QUEUE_NAME, result: "completed" });
      logger.info(
        {
          jobId: job.id,
          features: result.features,
          taskArns: result.taskArns,
        },
        "Recommendation retraining task started",
      );
    },
    {
      connection: createBullMqConnectionOptions(null),
      concurrency: 1,
    },
  );
  worker.on("failed", (job, error) => {
    backgroundJobsTotal.inc({ queue: QUEUE_NAME, result: "failed" });
    logger.error({ error, jobId: job?.id }, "Recommendation retraining job failed");
  });
  worker.on("error", (error) => {
    logger.error({ error }, "Recommendation retraining worker error");
  });
  await queue.upsertJobScheduler(
    SCHEDULER_ID,
    { every: env.RETRAIN_INTERVAL_MS },
    {
      name: JOB_NAME,
      data: {},
      opts: {
        attempts: 3,
        backoff: { type: "exponential", delay: 60_000 },
        removeOnComplete: { count: 30 },
        removeOnFail: { count: 100 },
      },
    },
  );
  return {
    stop: async () => {
      await Promise.all([worker.close(), queue.close()]);
    },
  };
};
