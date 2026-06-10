import { Resend } from "resend";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

let resend: Resend | null = null;

export const getResend = (): Resend => {
  if (!env.RESEND_API_KEY) {
    throw new AppError(503, "RESEND_NOT_CONFIGURED", "Resend email is not configured");
  }
  resend ??= new Resend(env.RESEND_API_KEY);
  return resend;
};
