import { Router, raw } from "express";
import type { StripeWebhookController } from "../../controllers/webhooks/StripeWebhookController.js";

export const createStripeWebhookRouter = (controller: StripeWebhookController): Router => {
  const router = Router();
  router.post("/", raw({ type: "application/json" }), controller.handle);
  return router;
};
