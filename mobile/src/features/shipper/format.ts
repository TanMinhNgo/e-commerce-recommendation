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

export const formatMoney = (amount: number, currency: string, locale: 'vi' | 'en' = 'vi'): string =>
  new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount / 100);

export const getStatusLabel = (status: string, t: (key: string) => string): string => {
  switch (status) {
    case 'ready_for_pickup':
      return t('statusReady');
    case 'shipping':
      return t('statusShipping');
    case 'delivery_failed':
      return t('statusDeliveryFailed');
    case 'delivered':
      return t('statusDelivered');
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
