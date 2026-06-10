import { Router } from "express";
import type { CartController } from "../../controllers/shop/CartController.js";
import { validateBody } from "../../middleware/validate.js";
import { cartItemInputSchema, cartItemUpdateSchema } from "../../types/schemas.js";

export const createCartRouter = (controller: CartController): Router => {
  const router = Router();
  router.get("/", controller.get);
  router.post("/items", validateBody(cartItemInputSchema), controller.add);
  router.patch("/items/:productId", validateBody(cartItemUpdateSchema), controller.update);
  router.delete("/", controller.clear);
  return router;
};
