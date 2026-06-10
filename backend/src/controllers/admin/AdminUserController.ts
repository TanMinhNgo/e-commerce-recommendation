import type { RequestHandler } from "express";
import type { UserService } from "../../services/user/UserService.js";
import { userRoleUpdateSchema } from "../../types/schemas.js";
import { sendSuccess } from "../../utils/response.js";

export class AdminUserController {
  public constructor(private readonly userService: UserService) {}

  public readonly updateRole: RequestHandler = async (request, response) => {
    const clerkId = String(request.params.clerkId);
    const input = userRoleUpdateSchema.parse(request.body);
    sendSuccess(response, await this.userService.updateRole(clerkId, input.role));
  };
}
