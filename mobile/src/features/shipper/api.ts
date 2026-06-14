import type {
  DeliveryActionStatus,
  ShipperOrder,
  UpdatedShipperOrder,
} from '@/features/shipper/types';
import { apiRequest } from '@/lib/api-client';

export const getAssignedOrders = (token: string): Promise<ShipperOrder[]> =>
  apiRequest('/api/v1/shipping/orders', token);

export const updateDeliveryStatus = (
  token: string,
  orderId: string,
  input: { status: DeliveryActionStatus; note?: string },
): Promise<UpdatedShipperOrder> =>
  apiRequest(`/api/v1/shipping/orders/${orderId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
