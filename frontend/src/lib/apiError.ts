import type { ApiErrorBody } from "@/types/api";

export class ApiError extends Error {
  public readonly code: string;
  public readonly details: unknown;
  public readonly requestId?: string;
  public readonly status: number;

  public constructor(
    status: number,
    body: ApiErrorBody,
    requestId?: string,
  ) {
    super(body.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.details = body.details;
    this.requestId = requestId;
  }
}
