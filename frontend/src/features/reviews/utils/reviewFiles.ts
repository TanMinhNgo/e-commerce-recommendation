const MAX_REVIEW_IMAGE_BYTES = 5 * 1024 * 1024;
const allowedReviewImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export interface ReviewFileValidation {
  accepted: File[];
  error?: string;
}

export const validateReviewFiles = (
  files: File[],
  existingCount: number,
): ReviewFileValidation => {
  if (existingCount + files.length > 6) {
    return {
      accepted: [],
      error: `Bạn chỉ có thể thêm ${String(Math.max(0, 6 - existingCount))} ảnh nữa.`,
    };
  }
  const invalidType = files.find((file) => !allowedReviewImageTypes.has(file.type));
  if (invalidType) {
    return {
      accepted: [],
      error: "Ảnh phải là JPEG, PNG, WebP hoặc AVIF.",
    };
  }
  const oversized = files.find((file) => file.size > MAX_REVIEW_IMAGE_BYTES);
  if (oversized) {
    return {
      accepted: [],
      error: "Mỗi ảnh phải nhỏ hơn hoặc bằng 5 MB.",
    };
  }
  return { accepted: files };
};
