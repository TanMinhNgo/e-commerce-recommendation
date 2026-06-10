import type { RequestHandler } from "express";
import type { AdminOrderService } from "../../services/admin/AdminOrderService.js";
import {
  objectIdSchema,
  paymentReviewResolutionSchema,
  refundDecisionSchema,
} from "../../types/schemas.js";
import { getRequestActor } from "../../types/actor.js";
import { sendSuccess } from "../../utils/response.js";

export class AdminOrderController {
  public constructor(private readonly orderService: AdminOrderService) {}

  public readonly listPaymentReviews: RequestHandler = async (_request, response) => {
    sendSuccess(response, await this.orderService.listPaymentReviews());
  };

  public readonly resolvePaymentReview: RequestHandler = async (request, response) => {
    const orderId = objectIdSchema.parse(request.params.id);
    const input = paymentReviewResolutionSchema.parse(request.body);
    sendSuccess(response, await this.orderService.resolvePaymentReview(orderId, input));
  };

  public readonly listRefundRequests: RequestHandler = async (_request, response) => {
    sendSuccess(response, await this.orderService.listRefundRequests());
  };

  public readonly resolveRefundRequest: RequestHandler = async (request, response) => {
    const orderId = objectIdSchema.parse(request.params.id);
    const input = refundDecisionSchema.parse(request.body);
    sendSuccess(
      response,
      await this.orderService.resolveRefundRequest(
        orderId,
        getRequestActor(request).userId,
        input,
      ),
    );
  };
}
