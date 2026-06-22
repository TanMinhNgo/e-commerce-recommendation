import type { OrderStatus } from './types';

export const orderStatusLabel = (
  status: OrderStatus,
  t: (key: string) => string,
): string => {
  const labelKeys: Record<OrderStatus, string> = {
    pending: 'statusPending',
    paid: 'statusPaid',
    payment_review: 'statusPaymentReview',
    refund_pending: 'statusRefundPending',
    processing: 'statusProcessing',
    ready_for_pickup: 'statusReady',
    shipping: 'statusShipping',
    delivered: 'statusDelivered',
    delivery_failed: 'statusDeliveryFailed',
    refund_requested: 'statusRefundRequested',
    refunded: 'statusRefunded',
    cancelled: 'statusCancelled',
  };
  return t(labelKeys[status]);
};
