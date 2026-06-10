import multer from "multer";
import { AppError } from "../utils/AppError.js";

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const createImageUpload = (entity: "Product" | "Review") => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(
        new AppError(
          400,
          `${entity.toUpperCase()}_IMAGE_TYPE_INVALID`,
          `${entity} image must be JPEG, PNG, WebP, or AVIF`,
        ),
      );
      return;
    }
    callback(null, true);
  },
});

export const productImageUpload = createImageUpload("Product");
export const reviewImageUpload = createImageUpload("Review");
