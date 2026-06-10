import { Router } from "express";
import type { CouponController } from "../../controllers/admin/CouponController.js";
import type { CategoryController } from "../../controllers/shop/CategoryController.js";
import type { ProductController } from "../../controllers/shop/ProductController.js";
import type { ShopStaffOrderController } from "../../controllers/shopStaff/ShopStaffOrderController.js";
import { requireClerkAuth } from "../../middleware/clerkAuth.js";
import { requireRoles } from "../../middleware/roleAuth.js";
import { validateBody } from "../../middleware/validate.js";
import { productImageUpload } from "../../middleware/productImageUpload.js";
import {
  categoryInputSchema,
  couponInputSchema,
  productInputSchema,
  productUpdateSchema,
  refundRequestSchema,
  shipperAssignmentSchema,
  shopOrderStatusUpdateSchema,
} from "../../types/schemas.js";

export const createShopStaffRouter = (
  productController: ProductController,
  categoryController: CategoryController,
  couponController: CouponController,
  orderController: ShopStaffOrderController,
): Router => {
  const router = Router();
  router.use(requireClerkAuth, requireRoles("shop_staff", "admin"));
  router.post("/products", validateBody(productInputSchema), productController.create);
  router.patch("/products/:id", validateBody(productUpdateSchema), productController.update);
  router.delete("/products/:id", productController.remove);
  router.post(
    "/products/:id/images",
    productImageUpload.single("image"),
    productController.uploadImage,
  );
  router.delete("/products/:id/images/:fileId", productController.removeImage);
  router.post("/categories", validateBody(categoryInputSchema), categoryController.create);
  router.post("/coupons", validateBody(couponInputSchema), couponController.create);
  router.post("/vouchers", validateBody(couponInputSchema), couponController.create);
  router.get("/orders", orderController.list);
  router.patch(
    "/orders/:id/status",
    validateBody(shopOrderStatusUpdateSchema),
    orderController.updateStatus,
  );
  router.patch(
    "/orders/:id/shipper",
    validateBody(shipperAssignmentSchema),
    orderController.assignShipper,
  );
  router.post(
    "/orders/:id/refund-request",
    validateBody(refundRequestSchema),
    orderController.requestRefund,
  );
  return router;
};
