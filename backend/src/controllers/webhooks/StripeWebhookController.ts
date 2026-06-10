import type { RequestHandler } from "express";
import type { PaymentService } from "../../services/checkout/PaymentService.js";
import { sendSuccess } from "../../utils/response.js";

export class StripeWebhookController {
  public constructor(private readonly paymentService: PaymentService) {}

  public readonly handle: RequestHandler = async (request, response) => {
    await this.paymentService.handleWebhook(
      request.body as Buffer,
      request.header("stripe-signature"),
    );
    sendSuccess(response, { received: true });
  };
}
