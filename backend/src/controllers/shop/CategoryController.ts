import type { RequestHandler } from "express";
import { CategoryService } from "../../services/shop/CategoryService.js";
import {
  categoryUpdateSchema,
  objectIdSchema,
} from "../../types/schemas.js";
import { sendSuccess } from "../../utils/response.js";

export class CategoryController {
  public constructor(private readonly categoryService: CategoryService) {}

  public readonly list: RequestHandler = async (_request, response) => {
    sendSuccess(response, await this.categoryService.list());
  };

  public readonly create: RequestHandler = async (request, response) => {
    sendSuccess(response, await this.categoryService.create(request.body), null, 201);
  };

  public readonly update: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    const input = categoryUpdateSchema.parse(request.body);
    sendSuccess(response, await this.categoryService.update(id, input));
  };

  public readonly remove: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    sendSuccess(response, await this.categoryService.remove(id));
  };
}
