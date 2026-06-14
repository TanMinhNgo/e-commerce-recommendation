import type { RequestHandler } from "express";
import { z } from "zod";
import type { UserService } from "../../services/user/UserService.js";
import { paginationSchema } from "../../types/schemas.js";
import { sendSuccess } from "../../utils/response.js";

const shipperListQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(160).optional(),
});

export class StaffDirectoryController {
  public constructor(private readonly userService: UserService) {}

  public readonly listShippers: RequestHandler = async (request, response) => {
    const result = await this.userService.listShippers(
      shipperListQuerySchema.parse(request.query),
    );
    sendSuccess(response, result.items, result.meta);
  };
}
