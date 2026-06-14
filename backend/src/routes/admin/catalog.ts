import { Router } from "express";
import type { AdminOrderController } from "../../controllers/admin/AdminOrderController.js";
import type { AdminUserController } from "../../controllers/admin/AdminUserController.js";
import { requireClerkAuth } from "../../middleware/clerkAuth.js";
import { requireRoles } from "../../middleware/roleAuth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  paymentReviewResolutionSchema,
  refundDecisionSchema,
  userRoleUpdateSchema,
} from "../../types/schemas.js";

export const createAdminCatalogRouter = (
  orderController: AdminOrderController,
  userController: AdminUserController,
): Router => {
  const router = Router();
  router.use(requireClerkAuth, requireRoles("admin"));
  router.get("/users", userController.list);
  router.patch(
    "/users/:clerkId/role",
    validateBody(userRoleUpdateSchema),
    userController.updateRole,
  );
  router.get("/orders", orderController.list);
  router.get("/orders/payment-review", orderController.listPaymentReviews);
  router.post(
    "/orders/:id/payment-review/resolve",
    validateBody(paymentReviewResolutionSchema),
    orderController.resolvePaymentReview,
  );
  router.get("/orders/refund-requests", orderController.listRefundRequests);
  router.post(
    "/orders/:id/refund-request/resolve",
    validateBody(refundDecisionSchema),
    orderController.resolveRefundRequest,
  );
  return router;
};
