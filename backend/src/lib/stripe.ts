import Stripe from "stripe";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

let stripeClient: Stripe | null = null;

export const getStripe = (): Stripe => {
  if (!env.STRIPE_SECRET_KEY) {
    throw new AppError(
      503,
      "PAYMENT_PROVIDER_NOT_CONFIGURED",
      "Stripe is not configured for this environment",
    );
  }
  stripeClient ??= new Stripe(env.STRIPE_SECRET_KEY);
  return stripeClient;
};
