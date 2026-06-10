import type { RequestHandler } from "express";
import type { CheckoutService } from "../../services/checkout/CheckoutService.js";
import { getRequestIdentity } from "../../utils/requestIdentity.js";
import { sendSuccess } from "../../utils/response.js";
import { idempotencyKeySchema } from "../../types/schemas.js";

export class CheckoutController {
  public constructor(private readonly checkoutService: CheckoutService) {}

  public readonly quote: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.checkoutService.quote(
        getRequestIdentity(request),
        request.body.voucherCode ?? request.body.couponCode,
      ),
    );
  };

  public readonly create: RequestHandler = async (request, response) => {
    const idempotencyKey = idempotencyKeySchema.parse(request.header("idempotency-key"));
    sendSuccess(
      response,
      await this.checkoutService.createCheckout(
        getRequestIdentity(request),
        request.body,
        idempotencyKey,
      ),
      null,
      201,
    );
  };
}
