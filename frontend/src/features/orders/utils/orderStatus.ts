import type { OrderStatus, OrderStatusEvent } from "@/types/orderRealtime";

const statusContent: Record<
  OrderStatus,
  { label: string; description: string }
> = {
  pending: {
    label: "Chờ thanh toán",
    description: "Stripe chưa được backend xác nhận thanh toán.",
  },
  paid: {
    label: "Đã thanh toán",
    description: "Thanh toán đã được xác minh và đơn đang chờ xử lý.",
  },
  payment_review: {
    label: "Đang kiểm tra thanh toán",
    description: "Đội ngũ đang kiểm tra một thanh toán đến muộn.",
  },
  refund_pending: {
    label: "Đang hoàn tiền",
    description: "Yêu cầu hoàn tiền đang được nhà cung cấp xử lý.",
  },
  processing: {
    label: "Đang chuẩn bị",
    description: "Cửa hàng đang chuẩn bị các sản phẩm trong đơn.",
  },
  ready_for_pickup: {
    label: "Sẵn sàng giao",
    description: "Đơn đã đóng gói và chờ đơn vị giao hàng nhận.",
  },
  shipping: {
    label: "Đang giao",
    description: "Đơn hàng đang trên đường đến địa chỉ nhận.",
  },
  delivered: {
    label: "Đã giao",
    description: "Đơn hàng đã được giao thành công.",
  },
  delivery_failed: {
    label: "Giao hàng chưa thành công",
    description: "Đơn vị giao hàng cần thực hiện lại hoặc hỗ trợ thêm.",
  },
  refund_requested: {
    label: "Đã yêu cầu hoàn tiền",
    description: "Yêu cầu đang chờ phê duyệt.",
  },
  refunded: {
    label: "Đã hoàn tiền",
    description: "Nhà cung cấp thanh toán đã hoàn tất hoàn tiền.",
  },
  cancelled: {
    label: "Đã hủy",
    description: "Đơn chưa thanh toán đã hết hạn hoặc bị hủy.",
  },
};

const reasonLabels: Record<OrderStatusEvent["reason"], string> = {
  payment_confirmed: "Stripe đã xác nhận thanh toán.",
  payment_requires_review: "Thanh toán cần được kiểm tra thủ công.",
  refund_requested: "Cửa hàng đã gửi yêu cầu hoàn tiền.",
  refund_completed: "Nhà cung cấp đã hoàn tất hoàn tiền.",
  refund_failed: "Hoàn tiền tự động chưa thành công.",
  checkout_expired: "Phiên thanh toán hết hạn và tồn kho đã được giải phóng.",
  shop_confirmed: "Cửa hàng đã xác nhận và bắt đầu chuẩn bị đơn.",
  ready_for_pickup: "Đơn đã sẵn sàng để đơn vị giao hàng nhận.",
  shipper_assigned: "Một đơn vị giao hàng đã được phân công.",
  picked_up: "Đơn vị giao hàng đã nhận kiện hàng.",
  order_delivered: "Đơn đã được giao thành công.",
  delivery_failed: "Lần giao hàng chưa thành công.",
  refund_approved: "Yêu cầu hoàn tiền đã được phê duyệt.",
  refund_rejected: "Yêu cầu hoàn tiền bị từ chối và đơn tiếp tục xử lý.",
};

export const getOrderStatusContent = (status: OrderStatus) =>
  statusContent[status];

export const getOrderReasonLabel = (reason: OrderStatusEvent["reason"]) =>
  reasonLabels[reason];

export const orderStatusStages: OrderStatus[] = [
  "pending",
  "paid",
  "processing",
  "ready_for_pickup",
  "shipping",
  "delivered",
];
