import type { RequestHandler } from "express";
import type { CouponService } from "../../services/shop/CouponService.js";
import { sendSuccess } from "../../utils/response.js";

export class CouponController {
  public constructor(private readonly couponService: CouponService) {}

  public readonly create: RequestHandler = async (request, response) => {
    sendSuccess(response, await this.couponService.create(request.body), null, 201);
  };

  public readonly listActive: RequestHandler = async (_request, response) => {
    sendSuccess(response, await this.couponService.listActive());
  };
}
