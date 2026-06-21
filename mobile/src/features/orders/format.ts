import type { OrderStatus } from './types';

export const orderStatusLabel = (status: OrderStatus): string => {
  const labels: Record<OrderStatus, string> = {
    pending: 'Chờ thanh toán',
    paid: 'Đã thanh toán',
    payment_review: 'Đang kiểm tra thanh toán',
    refund_pending: 'Đang hoàn tiền',
    processing: 'Đang chuẩn bị',
    ready_for_pickup: 'Sẵn sàng giao',
    shipping: 'Đang giao',
    delivered: 'Đã giao',
    delivery_failed: 'Giao chưa thành công',
    refund_requested: 'Đã yêu cầu hoàn tiền',
    refunded: 'Đã hoàn tiền',
    cancelled: 'Đã hủy',
  };
  return labels[status];
};
