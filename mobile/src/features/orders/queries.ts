import { useAuth } from '@clerk/expo';
import { useQuery } from '@tanstack/react-query';

import { getOrder, listOrders } from '@/features/orders/api';

export const ordersKey = ['customer', 'orders'] as const;

export const useOrders = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: ordersKey,
    staleTime: 30_000,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return listOrders(token);
    },
  });
};

export const useOrder = (orderId: string) => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...ordersKey, orderId],
    enabled: orderId.length > 0,
    staleTime: 15_000,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return getOrder(token, orderId);
    },
  });
};
