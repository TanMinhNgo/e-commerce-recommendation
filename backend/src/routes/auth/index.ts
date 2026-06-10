import { Router } from "express";
import type { AuthController } from "../../controllers/auth/AuthController.js";
import { requireClerkAuth } from "../../middleware/clerkAuth.js";

export const createAuthRouter = (controller: AuthController): Router => {
  const router = Router();
  router.post("/guest-session", controller.createGuestSession);
  router.use(requireClerkAuth);
  router.get("/me", controller.me);
  router.post("/merge-guest-cart", controller.mergeGuestCart);
  return router;
};
