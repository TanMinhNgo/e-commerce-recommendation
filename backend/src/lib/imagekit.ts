import ImageKit from "@imagekit/nodejs";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

let imageKit: ImageKit | null = null;

export const getImageKit = (): ImageKit => {
  if (!env.IMAGEKIT_PRIVATE_KEY) {
    throw new AppError(
      503,
      "IMAGEKIT_NOT_CONFIGURED",
      "ImageKit product image upload is not configured",
    );
  }
  imageKit ??= new ImageKit({ privateKey: env.IMAGEKIT_PRIVATE_KEY });
  return imageKit;
};
