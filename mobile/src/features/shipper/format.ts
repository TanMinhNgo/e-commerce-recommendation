import type {
  DeliveryActionStatus,
  DeliveryStatus,
  ShippingAddress,
} from '@/features/shipper/types';

export const formatAddress = (address: ShippingAddress): string =>
  [
    address.line1,
    address.line2,
    `${address.city}, ${address.state} ${address.postalCode}`,
    address.country,
  ]
    .filter(Boolean)
    .join(', ');

export const formatMoney = (amount: number, currency: string): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount / 100);

export const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'ready_for_pickup':
      return 'Chờ lấy hàng';
    case 'shipping':
      return 'Đang giao';
    case 'delivery_failed':
      return 'Giao chưa thành công';
    case 'delivered':
      return 'Đã giao';
    default:
      return status;
  }
};

export const getAllowedDeliveryActions = (
  status: DeliveryStatus,
): DeliveryActionStatus[] => {
  if (status === 'ready_for_pickup' || status === 'delivery_failed') {
    return ['shipping'];
  }
  return ['delivered', 'delivery_failed'];
};
