import type { RequestHandler } from "express";
import { z } from "zod";
import type { AdminOrderService } from "../../services/admin/AdminOrderService.js";
import {
  objectIdSchema,
  paginationSchema,
  paymentReviewResolutionSchema,
  refundDecisionSchema,
} from "../../types/schemas.js";
import { getRequestActor } from "../../types/actor.js";
import { sendSuccess } from "../../utils/response.js";

const adminOrderListQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(160).optional(),
  status: z
    .enum([
      "pending",
      "paid",
      "payment_review",
      "refund_pending",
      "processing",
      "ready_for_pickup",
      "shipping",
      "delivered",
      "delivery_failed",
      "refund_requested",
      "refunded",
      "cancelled",
    ])
    .optional(),
  assignedShipperId: z.string().trim().min(1).max(128).optional(),
});

export class AdminOrderController {
  public constructor(private readonly orderService: AdminOrderService) {}

  public readonly list: RequestHandler = async (request, response) => {
    const result = await this.orderService.list(
      adminOrderListQuerySchema.parse(request.query),
    );
    sendSuccess(response, result.items, result.meta);
  };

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
