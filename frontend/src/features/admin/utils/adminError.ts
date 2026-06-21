import { ApiError } from "@/lib/apiError";

const adminErrorMessages: Record<string, string> = {
  INSUFFICIENT_STOCK:
    "Tồn kho không còn đủ để fulfill đơn đã thanh toán. Kiểm tra lại sản phẩm trước khi quyết định.",
  PAID_PAYMENT_REQUIRED:
    "Cần có bản ghi thanh toán đã paid trước khi fulfill hoặc refund.",
  PAYMENT_INTENT_MISSING:
    "Thanh toán thiếu Stripe PaymentIntent nên chưa thể tạo refund tự động.",
  PAYMENT_REVIEW_NOT_ACTIONABLE:
    "Đơn này không còn ở trạng thái có thể xử lý payment review.",
  REFUND_REQUEST_NOT_ACTIONABLE:
    "Yêu cầu hoàn tiền này không còn ở trạng thái chờ admin xử lý.",
  STRIPE_UNAVAILABLE:
    "Stripe hiện chưa sẵn sàng. Vui lòng thử lại sau hoặc kiểm tra cấu hình thanh toán.",
  USER_NOT_FOUND: "Không tìm thấy người dùng đồng bộ với Clerk ID này.",
};

export const getAdminErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    return adminErrorMessages[error.code] ?? error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Không thể hoàn tất thao tác quản trị.";
};
