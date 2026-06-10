import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import multer from "multer";
import { logger } from "../lib/logger.js";
import { AppError } from "../utils/AppError.js";

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
  if (error instanceof multer.MulterError) {
    response.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      data: null,
      meta: null,
      error: {
        code: error.code === "LIMIT_FILE_SIZE"
          ? "IMAGE_TOO_LARGE"
          : "MULTIPART_UPLOAD_ERROR",
        message: error.code === "LIMIT_FILE_SIZE"
          ? "Image cannot exceed 5 MB"
          : error.message,
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      data: null,
      meta: null,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.flatten(),
      },
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      data: null,
      meta: null,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    });
    return;
  }

  request.log.error({ error }, "Unhandled request error");
  response.status(500).json({
    data: null,
    meta: null,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    },
  });
};
