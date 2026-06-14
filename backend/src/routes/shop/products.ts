import { Router } from "express";
import type { ProductController } from "../../controllers/shop/ProductController.js";
import type { ReviewController } from "../../controllers/shop/ReviewController.js";
import { requireClerkAuth } from "../../middleware/clerkAuth.js";
import { reviewImageUpload } from "../../middleware/productImageUpload.js";

export const createProductRouter = (
  controller: ProductController,
  reviewController: ReviewController,
): Router => {
  const router = Router();
  router.get("/", controller.list);
  router.get("/:productId/reviews", reviewController.list);
  router.post("/:productId/reviews", requireClerkAuth, reviewController.create);
  router.get("/:productId/reviews/me", requireClerkAuth, reviewController.getMine);
  router.patch("/:productId/reviews/me", requireClerkAuth, reviewController.updateMine);
  router.post(
    "/:productId/reviews/me/images",
    requireClerkAuth,
    reviewImageUpload.single("image"),
    reviewController.uploadImage,
  );
  router.delete(
    "/:productId/reviews/me/images/:fileId",
    requireClerkAuth,
    reviewController.removeImage,
  );
  router.delete("/:productId/reviews/me", requireClerkAuth, reviewController.removeMine);
  router.get("/:slug", controller.getBySlug);
  return router;
};
