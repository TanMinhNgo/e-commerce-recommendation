import type { RequestHandler } from "express";
import type { ShipperOrderService } from "../../services/shipping/ShipperOrderService.js";
import {
  objectIdSchema,
  shipperOrderStatusUpdateSchema,
} from "../../types/schemas.js";
import { getRequestActor } from "../../types/actor.js";
import { sendSuccess } from "../../utils/response.js";

export class ShipperOrderController {
  public constructor(private readonly orderService: ShipperOrderService) {}

  public readonly listMine: RequestHandler = async (request, response) => {
    sendSuccess(response, await this.orderService.list(getRequestActor(request).userId));
  };

  public readonly updateStatus: RequestHandler = async (request, response) => {
    const orderId = objectIdSchema.parse(request.params.id);
    const input = shipperOrderStatusUpdateSchema.parse(request.body);
    sendSuccess(
      response,
      await this.orderService.updateStatus(
        orderId,
        getRequestActor(request).userId,
        input,
      ),
    );
  };
}
