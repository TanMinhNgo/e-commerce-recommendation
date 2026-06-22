import { useAuth } from '@clerk/expo';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io } from 'socket.io-client';

import { ordersKey } from '@/features/orders/queries';
import { apiUrl } from '@/lib/api-client';

interface OrderStatusEvent {
  orderId: string;
}

export const CustomerRealtimeProvider = (): null => {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !apiUrl) return;
    let active = true;
    let disconnect: (() => void) | undefined;

    void (async () => {
      const token = await getToken();
      if (!active || !token) return;
      const socket = io(new URL(apiUrl).origin, {
        auth: { token },
        autoConnect: true,
        reconnection: true,
      });
      const refresh = () => {
        void queryClient.invalidateQueries({ queryKey: ordersKey });
      };
      const statusChanged = (event: OrderStatusEvent) => {
        refresh();
        void queryClient.invalidateQueries({ queryKey: [...ordersKey, event.orderId] });
      };
      socket.on('orders:connected', refresh);
      socket.on('order:status', statusChanged);
      disconnect = () => {
        socket.off('orders:connected', refresh);
        socket.off('order:status', statusChanged);
        socket.disconnect();
      };
    })();

    return () => {
      active = false;
      disconnect?.();
    };
  }, [getToken, isLoaded, isSignedIn, queryClient]);

  return null;
};
