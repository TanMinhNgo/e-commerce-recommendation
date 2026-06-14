import type { RequestHandler } from "express";
import { z } from "zod";
import { EventService } from "../../services/recommendations/EventService.js";
import { ProductService } from "../../services/shop/ProductService.js";
import type { ProductImageService } from "../../services/shop/ProductImageService.js";
import { behaviorEventInputSchema, objectIdSchema, paginationSchema } from "../../types/schemas.js";
import { sendSuccess } from "../../utils/response.js";
import {
  getOptionalAuthenticatedUserId,
  getOptionalGuestSessionId,
} from "../../utils/requestIdentity.js";

const listQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).optional(),
  category: objectIdSchema.optional(),
  minPrice: z.coerce.number().int().nonnegative().optional(),
  maxPrice: z.coerce.number().int().nonnegative().optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "popular"]).default("newest"),
});

const staffListQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).optional(),
  category: objectIdSchema.optional(),
  status: z.enum(["all", "active", "inactive"]).default("all"),
});

export class ProductController {
  public constructor(
    private readonly productService: ProductService,
    private readonly eventService: EventService,
    private readonly productImageService: ProductImageService,
  ) {}

  public readonly list: RequestHandler = async (request, response) => {
    const query = listQuerySchema.parse(request.query);
    const userId = getOptionalAuthenticatedUserId(request);
    const sessionId = userId ? undefined : getOptionalGuestSessionId(request);
    const identity = userId
      ? { userId }
      : sessionId
        ? { sessionId }
        : undefined;
    const result = await this.productService.list(query, identity);

    if (query.search) {
      if (userId || sessionId) {
        const event = behaviorEventInputSchema.parse({
          ...(userId ? { userId } : { sessionId }),
          type: "search",
          metadata: { query: query.search },
        });
        this.eventService.ingestAsync(event, () => undefined);
      }
    }

    sendSuccess(response, result.items, result.meta);
  };

  public readonly getBySlug: RequestHandler = async (request, response) => {
    const slug = z.string().parse(request.params.slug);
    const product = await this.productService.getBySlug(slug);
    const userId = getOptionalAuthenticatedUserId(request);
    const sessionId = userId ? undefined : getOptionalGuestSessionId(request);
    if (userId || sessionId) {
      const event = behaviorEventInputSchema.parse({
        ...(userId ? { userId } : { sessionId }),
        type: "view",
        productId: String(product._id),
      });
      this.eventService.ingestAsync(event, () => undefined);
    }
    sendSuccess(response, product);
  };

  public readonly listForStaff: RequestHandler = async (request, response) => {
    const result = await this.productService.listForStaff(
      staffListQuerySchema.parse(request.query),
    );
    sendSuccess(response, result.items, result.meta);
  };

  public readonly create: RequestHandler = async (request, response) => {
    const product = await this.productService.create(request.body);
    sendSuccess(response, product, null, 201);
  };

  public readonly update: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    const product = await this.productService.update(id, request.body);
    sendSuccess(response, product);
  };

  public readonly remove: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    const product = await this.productService.remove(id);
    sendSuccess(response, product);
  };

  public readonly uploadImage: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    sendSuccess(
      response,
      await this.productImageService.upload(id, request.file),
      null,
      201,
    );
  };

  public readonly removeImage: RequestHandler = async (request, response) => {
    const id = objectIdSchema.parse(request.params.id);
    const fileId = z.string().trim().min(1).max(256).parse(request.params.fileId);
    sendSuccess(response, await this.productImageService.remove(id, fileId));
  };
}
