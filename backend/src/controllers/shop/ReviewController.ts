import type { RequestHandler } from "express";
import type { ReviewService } from "../../services/shop/ReviewService.js";
import type { ReviewImageService } from "../../services/shop/ReviewImageService.js";
import { z } from "zod";
import {
  objectIdSchema,
  paginationSchema,
  reviewInputSchema,
  reviewUpdateSchema,
} from "../../types/schemas.js";
import {
  getAuthenticatedUserId,
  getOptionalAuthenticatedUserId,
} from "../../utils/requestIdentity.js";
import { sendSuccess } from "../../utils/response.js";

export class ReviewController {
  public constructor(
    private readonly reviewService: ReviewService,
    private readonly reviewImageService: ReviewImageService,
  ) {}

  public readonly list: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    const query = paginationSchema.parse(request.query);
    const result = await this.reviewService.list(
      productId,
      query,
      getOptionalAuthenticatedUserId(request),
    );
    sendSuccess(response, result.items, result.meta);
  };

  public readonly create: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    const input = reviewInputSchema.parse(request.body);
    const review = await this.reviewService.create(
      productId,
      getAuthenticatedUserId(request),
      input,
    );
    sendSuccess(response, review, null, 201);
  };

  public readonly getMine: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    const review = await this.reviewService.getMine(
      productId,
      getAuthenticatedUserId(request),
    );
    sendSuccess(response, review);
  };

  public readonly updateMine: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    const input = reviewUpdateSchema.parse(request.body);
    const review = await this.reviewService.update(
      productId,
      getAuthenticatedUserId(request),
      input,
    );
    sendSuccess(response, review);
  };

  public readonly removeMine: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    const userId = getAuthenticatedUserId(request);
    await this.reviewImageService.removeAll(productId, userId);
    const review = await this.reviewService.remove(
      productId,
      userId,
    );
    sendSuccess(response, review);
  };

  public readonly uploadImage: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    const review = await this.reviewImageService.upload(
      productId,
      getAuthenticatedUserId(request),
      request.file,
    );
    sendSuccess(response, review, null, 201);
  };

  public readonly removeImage: RequestHandler = async (request, response) => {
    const productId = objectIdSchema.parse(request.params.productId);
    const fileId = z.string().trim().min(1).max(256).parse(request.params.fileId);
    const review = await this.reviewImageService.remove(
      productId,
      getAuthenticatedUserId(request),
      fileId,
    );
    sendSuccess(response, review);
  };
}
