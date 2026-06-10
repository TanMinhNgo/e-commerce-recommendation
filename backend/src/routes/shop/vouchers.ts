import { Router } from "express";
import type { CouponController } from "../../controllers/admin/CouponController.js";

export const createVoucherRouter = (controller: CouponController): Router => {
  const router = Router();
  router.get("/", controller.listActive);
  return router;
};
