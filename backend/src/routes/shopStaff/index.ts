import { Router } from "express";
import type { CouponController } from "../../controllers/admin/CouponController.js";
import type { CategoryController } from "../../controllers/shop/CategoryController.js";
import type { ProductController } from "../../controllers/shop/ProductController.js";
import type { StaffDirectoryController } from "../../controllers/shopStaff/StaffDirectoryController.js";
import type { ShopStaffOrderController } from "../../controllers/shopStaff/ShopStaffOrderController.js";
import { requireClerkAuth } from "../../middleware/clerkAuth.js";
import { requireRoles } from "../../middleware/roleAuth.js";
import { validateBody } from "../../middleware/validate.js";
import { productImageUpload } from "../../middleware/productImageUpload.js";
import {
  categoryInputSchema,
  categoryUpdateSchema,
  couponInputSchema,
  couponUpdateSchema,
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
  directoryController: StaffDirectoryController,
): Router => {
  const router = Router();
  router.use(requireClerkAuth, requireRoles("shop_staff", "admin"));
  router.get("/products", productController.listForStaff);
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
  router.patch(
    "/categories/:id",
    validateBody(categoryUpdateSchema),
    categoryController.update,
  );
  router.delete("/categories/:id", categoryController.remove);
  router.post("/coupons", validateBody(couponInputSchema), couponController.create);
  router.post("/vouchers", validateBody(couponInputSchema), couponController.create);
  router.get("/vouchers", couponController.listManaged);
  router.patch(
    "/vouchers/:id",
    validateBody(couponUpdateSchema),
    couponController.update,
  );
  router.delete("/vouchers/:id", couponController.deactivate);
  router.get("/shippers", directoryController.listShippers);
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
