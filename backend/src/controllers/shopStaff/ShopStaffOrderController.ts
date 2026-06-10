import type { RequestHandler } from "express";
import type { ShopStaffOrderService } from "../../services/shopStaff/ShopStaffOrderService.js";
import {
  objectIdSchema,
  refundRequestSchema,
  shipperAssignmentSchema,
  shopOrderStatusUpdateSchema,
} from "../../types/schemas.js";
import { getRequestActor } from "../../types/actor.js";
import { sendSuccess } from "../../utils/response.js";

export class ShopStaffOrderController {
  public constructor(private readonly orderService: ShopStaffOrderService) {}

  public readonly list: RequestHandler = async (_request, response) => {
    sendSuccess(response, await this.orderService.list());
  };

  public readonly updateStatus: RequestHandler = async (request, response) => {
    const orderId = objectIdSchema.parse(request.params.id);
    const input = shopOrderStatusUpdateSchema.parse(request.body);
    sendSuccess(response, await this.orderService.updateStatus(orderId, input));
  };

  public readonly assignShipper: RequestHandler = async (request, response) => {
    const orderId = objectIdSchema.parse(request.params.id);
    const input = shipperAssignmentSchema.parse(request.body);
    sendSuccess(response, await this.orderService.assignShipper(orderId, input));
  };

  public readonly requestRefund: RequestHandler = async (request, response) => {
    const orderId = objectIdSchema.parse(request.params.id);
    const input = refundRequestSchema.parse(request.body);
    sendSuccess(
      response,
      await this.orderService.requestRefund(
        orderId,
        getRequestActor(request).userId,
        input,
      ),
    );
  };
}
