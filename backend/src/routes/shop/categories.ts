import { Router } from "express";
import type { CategoryController } from "../../controllers/shop/CategoryController.js";

export const createCategoryRouter = (controller: CategoryController): Router => {
  const router = Router();
  router.get("/", controller.list);
  return router;
};
