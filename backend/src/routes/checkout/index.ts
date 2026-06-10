import { Router } from "express";
import type { CheckoutController } from "../../controllers/checkout/CheckoutController.js";
import { validateBody } from "../../middleware/validate.js";
import { checkoutInputSchema, checkoutQuoteInputSchema } from "../../types/schemas.js";

export const createCheckoutRouter = (controller: CheckoutController): Router => {
  const router = Router();
  router.post("/quote", validateBody(checkoutQuoteInputSchema), controller.quote);
  router.post("/", validateBody(checkoutInputSchema), controller.create);
  return router;
};
