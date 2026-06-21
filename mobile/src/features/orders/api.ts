import { apiRequest } from '@/lib/api-client';

import type { Order } from './types';

export const listOrders = (token: string): Promise<Order[]> =>
  apiRequest<Order[]>('/api/v1/orders', token);

export const getOrder = (token: string, orderId: string): Promise<Order> =>
  apiRequest<Order>(`/api/v1/orders/${encodeURIComponent(orderId)}`, token);
