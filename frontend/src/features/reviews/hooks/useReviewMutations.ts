import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Review, ReviewInput } from "@/features/reviews/types";
import { ApiError } from "@/lib/apiError";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";

const reviewErrorMessage = (error: Error): string => {
  if (!(error instanceof ApiError)) {
    return "Không thể cập nhật đánh giá lúc này.";
  }
  const messages: Record<string, string> = {
    REVIEW_EXISTS: "Bạn đã đánh giá sản phẩm này.",
    REVIEW_NOT_FOUND: "Không tìm thấy đánh giá của bạn.",
    REVIEW_IMAGE_LIMIT: "Mỗi đánh giá chỉ được có tối đa 6 ảnh.",
    REVIEW_IMAGE_TYPE_INVALID: "Ảnh phải là JPEG, PNG, WebP hoặc AVIF.",
    REVIEW_IMAGE_NOT_FOUND: "Ảnh này không còn tồn tại trong đánh giá.",
    IMAGEKIT_NOT_CONFIGURED: "Dịch vụ tải ảnh chưa được cấu hình.",
  };
  return messages[error.code] ?? error.message;
};

export const useReviewMutations = (productId: string) => {
  const queryClient = useQueryClient();
  const invalidate = async (): Promise<void> => {
    await queryClient.invalidateQueries({
      queryKey: [...queryKeys.reviews, productId],
    });
  };
  const handleError = (error: Error): void => {
    toast.error(reviewErrorMessage(error));
  };

  const create = useMutation({
    mutationFn: async (input: ReviewInput) =>
      (
        await apiClient.request<Review>(`products/${productId}/reviews`, {
          method: "POST",
          json: input,
        })
      ).data,
    onError: handleError,
    onSuccess: () => toast.success("Đánh giá đã được đăng."),
    onSettled: invalidate,
  });

  const update = useMutation({
    mutationFn: async (input: ReviewInput) =>
      (
        await apiClient.request<Review>(`products/${productId}/reviews/me`, {
          method: "PATCH",
          json: input,
        })
      ).data,
    onError: handleError,
    onSuccess: () => toast.success("Đánh giá đã được cập nhật."),
    onSettled: invalidate,
  });

  const remove = useMutation({
    mutationFn: async () =>
      (
        await apiClient.request<Review>(`products/${productId}/reviews/me`, {
          method: "DELETE",
        })
      ).data,
    onError: handleError,
    onSuccess: () => toast.success("Đánh giá đã được xóa."),
    onSettled: invalidate,
  });

  const uploadImage = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("image", file);
      return (
        await apiClient.request<Review>(
          `products/${productId}/reviews/me/images`,
          { method: "POST", body },
        )
      ).data;
    },
    onError: handleError,
    onSettled: invalidate,
  });

  const removeImage = useMutation({
    mutationFn: async (fileId: string) =>
      (
        await apiClient.request<Review>(
          `products/${productId}/reviews/me/images/${encodeURIComponent(fileId)}`,
          { method: "DELETE" },
        )
      ).data,
    onError: handleError,
    onSettled: invalidate,
  });

  return { create, remove, removeImage, update, uploadImage };
};
