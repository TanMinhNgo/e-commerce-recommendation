import type { RequestHandler } from "express";
import { objectIdSchema } from "../../types/schemas.js";
import type { CartService } from "../../services/shop/CartService.js";
import { getRequestIdentity } from "../../utils/requestIdentity.js";
import { sendSuccess } from "../../utils/response.js";

export class CartController {
  public constructor(private readonly cartService: CartService) {}

  public readonly get: RequestHandler = async (request, response) => {
    sendSuccess(response, await this.cartService.get(getRequestIdentity(request)));
  };

  public readonly add: RequestHandler = async (request, response) => {
    sendSuccess(
      response,
      await this.cartService.add(getRequestIdentity(request), request.body),
      null,
      201,
    );
  };

  public readonly update: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    sendSuccess(
      response,
      await this.cartService.update(
        getRequestIdentity(request),
        productId,
        request.body.variantId,
        request.body.quantity,
      ),
    );
  };

  public readonly clear: RequestHandler = async (request, response) => {
    await this.cartService.clear(getRequestIdentity(request));
    sendSuccess(response, { cleared: true });
  };
}
