import { ApiError } from "@/lib/apiError";

export const getStaffErrorMessage = (error: Error): string =>
  error instanceof ApiError ? `${error.code}: ${error.message}` : error.message;
