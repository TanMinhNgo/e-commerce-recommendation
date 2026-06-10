import { createServer } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./lib/mongoose.js";
import { logger } from "./lib/logger.js";
import {
  connectRedis,
  disconnectRedis,
  isRedisRequired,
} from "./lib/redis.js";
import { startReservationWorker } from "./jobs/reservationWorker.js";
import { startRetrainingWorker } from "./jobs/retrainingWorker.js";
import { closeSocketServer, createSocketServer } from "./lib/socket.js";
import { orderStatusPublisher } from "./services/realtime/OrderStatusPublisher.js";
import { startOrderEventWorker } from "./jobs/orderEventWorker.js";
import { startEmailWorker } from "./jobs/emailWorker.js";
import { closeOrderEventQueue } from "./jobs/orderEventQueue.js";
import { closeEmailQueue } from "./jobs/emailQueue.js";

const start = async (): Promise<void> => {
  await connectDatabase();
  if (isRedisRequired()) {
    await connectRedis();
  }
  const reservationWorker = env.RESERVATION_QUEUE_ENABLED
    ? await startReservationWorker(orderStatusPublisher)
    : null;
  const retrainingWorker = env.RETRAIN_QUEUE_ENABLED
    ? await startRetrainingWorker()
    : null;
  const server = createServer(createApp({ orderStatusPublisher }));
  const socketServer = await createSocketServer(server, orderStatusPublisher);
  const orderEventWorker = env.ORDER_EVENT_QUEUE_ENABLED
    ? await startOrderEventWorker(orderStatusPublisher)
    : null;
  const emailWorker = env.EMAIL_QUEUE_ENABLED
    ? await startEmailWorker()
    : null;

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, `API server listening on: http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: NodeJS.Signals): void => {
    logger.info({ signal }, "Shutting down");
    void closeSocketServer(socketServer).then(() =>
      Promise.all([
        ...(reservationWorker ? [reservationWorker.stop()] : []),
        ...(retrainingWorker ? [retrainingWorker.stop()] : []),
        ...(orderEventWorker ? [orderEventWorker.stop()] : []),
        ...(emailWorker ? [emailWorker.stop()] : []),
        closeOrderEventQueue(),
        closeEmailQueue(),
        disconnectDatabase(),
        ...(isRedisRequired() ? [disconnectRedis()] : []),
      ]),
    ).finally(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

start().catch((error: unknown) => {
  logger.fatal({ error }, "Failed to start server");
  process.exit(1);
});
