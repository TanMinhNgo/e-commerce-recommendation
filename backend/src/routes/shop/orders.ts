import { Router } from "express";
import type { OrderController } from "../../controllers/shop/OrderController.js";

export const createOrderRouter = (controller: OrderController): Router => {
  const router = Router();
  router.get("/", controller.list);
  router.get("/:id", controller.get);
  return router;
};
