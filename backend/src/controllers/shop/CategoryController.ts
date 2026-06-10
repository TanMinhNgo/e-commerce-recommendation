import type { RequestHandler } from "express";
import { CategoryService } from "../../services/shop/CategoryService.js";
import { sendSuccess } from "../../utils/response.js";

export class CategoryController {
  public constructor(private readonly categoryService: CategoryService) {}

  public readonly list: RequestHandler = async (_request, response) => {
    sendSuccess(response, await this.categoryService.list());
  };

  public readonly create: RequestHandler = async (request, response) => {
    sendSuccess(response, await this.categoryService.create(request.body), null, 201);
  };
}
