import type { RequestHandler } from "express";
import { z } from "zod";
import type { UserService } from "../../services/user/UserService.js";
import { actorRoleSchema } from "../../types/actor.js";
import { paginationSchema, userRoleUpdateSchema } from "../../types/schemas.js";
import { sendSuccess } from "../../utils/response.js";

const userListQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(160).optional(),
  role: actorRoleSchema.optional(),
});

export class AdminUserController {
  public constructor(private readonly userService: UserService) {}

  public readonly list: RequestHandler = async (request, response) => {
    const result = await this.userService.list(userListQuerySchema.parse(request.query));
    sendSuccess(response, result.items, result.meta);
  };

  public readonly updateRole: RequestHandler = async (request, response) => {
    const clerkId = String(request.params.clerkId);
    const input = userRoleUpdateSchema.parse(request.body);
    sendSuccess(response, await this.userService.updateRole(clerkId, input.role));
  };
}
