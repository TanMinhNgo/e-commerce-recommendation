import { Router, raw } from "express";
import type { ClerkWebhookController } from "../../controllers/webhooks/ClerkWebhookController.js";

export const createClerkWebhookRouter = (controller: ClerkWebhookController): Router => {
  const router = Router();
  router.post("/", raw({ type: "application/json" }), controller.handle);
  return router;
};
