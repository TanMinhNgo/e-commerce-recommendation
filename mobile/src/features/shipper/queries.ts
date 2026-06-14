import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getAssignedOrders, updateDeliveryStatus } from '@/features/shipper/api';
import type { DeliveryActionStatus, ShipperOrder } from '@/features/shipper/types';

export const assignedOrdersKey = ['shipper', 'orders'] as const;

export const useAssignedOrders = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: assignedOrdersKey,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return getAssignedOrders(token);
    },
  });
};

export const useDeliveryMutation = () => {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      orderId: string;
      status: DeliveryActionStatus;
      note?: string;
    }) => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return updateDeliveryStatus(token, input.orderId, {
        status: input.status,
        ...(input.note ? { note: input.note } : {}),
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(
        assignedOrdersKey,
        (current: ShipperOrder[] | undefined) => {
          if (!current) return [];
          if (updated.status === 'delivered') {
            return current.filter((order) => order._id !== updated._id);
          }
          const activeOrder: ShipperOrder = { ...updated, status: updated.status };
          return current.map((order) => (order._id === updated._id ? activeOrder : order));
        },
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: assignedOrdersKey }),
  });
};
