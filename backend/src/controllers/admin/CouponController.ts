import type { RequestHandler } from "express";
import { z } from "zod";
import type { CouponService } from "../../services/shop/CouponService.js";
import {
  couponUpdateSchema,
  objectIdSchema,
  paginationSchema,
} from "../../types/schemas.js";
import { sendSuccess } from "../../utils/response.js";

const managedVoucherQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(160).optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
});

export class CouponController {
  public constructor(private readonly couponService: CouponService) {}

  public readonly create: RequestHandler = async (request, response) => {
    sendSuccess(response, await this.couponService.create(request.body), null, 201);
  };

  public readonly listActive: RequestHandler = async (_request, response) => {
    sendSuccess(response, await this.couponService.listActive());
  };

  public readonly listManaged: RequestHandler = async (request, response) => {
    const result = await this.couponService.listManaged(
      managedVoucherQuerySchema.parse(request.query),
    );
    sendSuccess(response, result.items, result.meta);
  };

  public readonly update: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    const input = couponUpdateSchema.parse(request.body);
    sendSuccess(response, await this.couponService.update(id, input));
  };

  public readonly deactivate: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    sendSuccess(response, await this.couponService.deactivate(id));
  };
}
