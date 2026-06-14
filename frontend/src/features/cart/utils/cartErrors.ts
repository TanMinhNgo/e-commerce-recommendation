import { ApiError } from "@/lib/apiError";

const messages: Record<string, string> = {
  VARIANT_REQUIRED: "Vui lòng chọn phiên bản trước khi thêm vào giỏ.",
  VARIANT_NOT_FOUND: "Phiên bản này không còn khả dụng.",
  INSUFFICIENT_STOCK: "Số lượng yêu cầu vượt quá tồn kho hiện tại.",
  PRODUCT_NOT_FOUND: "Sản phẩm này đã bị gỡ khỏi cửa hàng.",
  CART_ITEM_NOT_FOUND: "Sản phẩm không còn trong giỏ hàng.",
  CART_MERGE_STOCK_CONFLICT:
    "Không thể gộp giỏ vì tổng số lượng vượt quá tồn kho.",
};

export const getCartErrorMessage = (error: Error): string =>
  error instanceof ApiError
    ? messages[error.code] ?? error.message
    : "Không thể cập nhật giỏ hàng lúc này.";
