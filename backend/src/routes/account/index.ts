import { Router } from "express";
import type { AccountController } from "../../controllers/account/AccountController.js";
import { requireClerkAuth } from "../../middleware/clerkAuth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  accountAddressInputSchema,
  accountAddressUpdateSchema,
  accountPreferencesSchema,
  wishlistItemSchema,
} from "../../types/schemas.js";

export const createAccountRouter = (controller: AccountController): Router => {
  const router = Router();
  router.use(requireClerkAuth);
  router
    .route("/addresses")
    .get(controller.listAddresses)
    .post(validateBody(accountAddressInputSchema), controller.createAddress);
  router
    .route("/addresses/:addressId")
    .patch(validateBody(accountAddressUpdateSchema), controller.updateAddress)
    .delete(controller.removeAddress);
  router.patch(
    "/preferences",
    validateBody(accountPreferencesSchema),
    controller.updatePreferences,
  );
  router
    .route("/wishlist")
    .get(controller.listWishlist)
    .post(validateBody(wishlistItemSchema), controller.addWishlistItem);
  router.delete("/wishlist/:productId", controller.removeWishlistItem);
  return router;
};
