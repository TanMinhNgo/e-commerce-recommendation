import type { Response } from "express";
import type { ApiMeta, ApiResponse } from "../types/api.js";

export const sendSuccess = <T>(
  response: Response,
  data: T,
  meta: ApiMeta | null = null,
  statusCode = 200,
): Response<ApiResponse<T>> =>
  response.status(statusCode).json({ data, meta, error: null });
