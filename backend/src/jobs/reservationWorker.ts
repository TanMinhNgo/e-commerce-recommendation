import { Queue, Worker } from "bullmq";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";
import { InventoryReservationService } from "../services/shop/InventoryReservationService.js";
import {
  orderStatusPublisher as defaultOrderStatusPublisher,
  type OrderStatusPublisher,
} from "../services/realtime/OrderStatusPublisher.js";
import { createBullMqConnectionOptions } from "./bullmq.js";
import {
  backgroundJobsTotal,
  reservationSweepReleasedTotal,
  reservationSweepsTotal,
} from "../lib/metrics.js";

export interface ReservationWorker {
  stop(): Promise<void>;
}

type ReservationSweepService = Pick<InventoryReservationService, "releaseExpired">;

const QUEUE_NAME = "inventory-reservations";
const JOB_NAME = "release-expired-reservations";
const SCHEDULER_ID = "reservation-sweep";

/** Releases expired reservations for one BullMQ job. */
export const runReservationSweep = async (
  service: ReservationSweepService,
): Promise<number> => {
  try {
    const released = await service.releaseExpired();
    reservationSweepsTotal.inc({ result: "completed" });
    if (released > 0) {
      reservationSweepReleasedTotal.inc(released);
    }
    return released;
  } catch (error) {
    reservationSweepsTotal.inc({ result: "failed" });
    throw error;
  }
};

/** Starts the Redis-backed reservation scheduler and worker. */
export const startReservationWorker = async (
  publisher: OrderStatusPublisher = defaultOrderStatusPublisher,
): Promise<ReservationWorker> => {
  const service = new InventoryReservationService(
    undefined,
    undefined,
    undefined,
    undefined,
    publisher,
  );
  const queueConnection = createBullMqConnectionOptions(2);
  const workerConnection = createBullMqConnectionOptions(null);
  const queue = new Queue(QUEUE_NAME, { connection: queueConnection });
  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      if (job.name !== JOB_NAME) {
        logger.warn({ jobId: job.id, jobName: job.name }, "Ignoring unknown reservation job");
        return;
      }

      const released = await runReservationSweep(service);
      backgroundJobsTotal.inc({ queue: QUEUE_NAME, result: "completed" });
      if (released > 0) {
        logger.info(
          { jobId: job.id, released },
          "Released expired inventory reservations",
        );
      }
    },
    {
      connection: workerConnection,
      concurrency: 1,
    },
  );

  worker.on("failed", (job, error) => {
    backgroundJobsTotal.inc({ queue: QUEUE_NAME, result: "failed" });
    logger.error({ error, jobId: job?.id }, "Inventory reservation sweep failed");
  });
  worker.on("error", (error) => {
    logger.error({ error }, "Reservation worker error");
  });

  await queue.upsertJobScheduler(
    SCHEDULER_ID,
    { every: env.RESERVATION_SWEEP_INTERVAL_MS },
    {
      name: JOB_NAME,
      data: {},
      opts: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 1000 },
      },
    },
  );

  return {
    stop: async () => {
      await Promise.all([worker.close(), queue.close()]);
    },
  };
};
