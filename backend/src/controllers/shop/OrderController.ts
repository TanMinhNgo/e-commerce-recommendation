import type { RequestHandler } from "express";
import type { OrderService } from "../../services/shop/OrderService.js";
import { objectIdSchema } from "../../types/schemas.js";
import { getRequestIdentity } from "../../utils/requestIdentity.js";
import { sendSuccess } from "../../utils/response.js";

export class OrderController {
  public constructor(private readonly orderService: OrderService) {}

  public readonly list: RequestHandler = async (request, response) => {
    sendSuccess(response, await this.orderService.list(getRequestIdentity(request)));
  };

  public readonly get: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    sendSuccess(response, await this.orderService.get(getRequestIdentity(request), id));
  };
}
