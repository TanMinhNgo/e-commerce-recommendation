import { Router } from "express";
import type { ShipperOrderController } from "../../controllers/shipping/ShipperOrderController.js";
import { requireClerkAuth } from "../../middleware/clerkAuth.js";
import { requireRoles } from "../../middleware/roleAuth.js";
import { validateBody } from "../../middleware/validate.js";
import { shipperOrderStatusUpdateSchema } from "../../types/schemas.js";

export const createShippingRouter = (
  controller: ShipperOrderController,
): Router => {
  const router = Router();
  router.use(requireClerkAuth, requireRoles("shipper"));
  router.get("/orders", controller.listMine);
  router.patch(
    "/orders/:id/status",
    validateBody(shipperOrderStatusUpdateSchema),
    controller.updateStatus,
  );
  return router;
};
