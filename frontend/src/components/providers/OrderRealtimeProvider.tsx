import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { applyOrderStatusEvent } from "@/features/orders/utils/applyOrderStatusEvent";
import { getOrderReasonLabel } from "@/features/orders/utils/orderStatus";
import { clientEnv } from "@/lib/env";
import { guestSessionManager } from "@/lib/guestSession";
import { createOrderSocket } from "@/lib/orderSocket";
import { queryKeys } from "@/lib/queryKeys";
import type { OrderStatusEvent } from "@/types/orderRealtime";

const notifiedEvents = new Set<string>();

export const OrderRealtimeProvider = (): null => {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isLoaded) return;
    const lifecycle = { active: true };
    let disconnect: (() => void) | undefined;

    void (async () => {
      const token = isSignedIn ? await getToken() : null;
      const auth = token
        ? { token }
        : { guestSessionToken: (await guestSessionManager.getValidSession()).sessionToken };
      if (!lifecycle.active) return;

      const socket = createOrderSocket({
        apiUrl: new URL(clientEnv.VITE_API_URL).origin,
        auth,
      });
      const connected = (): void => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
        void queryClient.invalidateQueries({ queryKey: queryKeys.shopStaff });
      };
      const statusChanged = (event: OrderStatusEvent): void => {
        applyOrderStatusEvent(queryClient, event);
        void queryClient.invalidateQueries({ queryKey: queryKeys.shopStaff });
        const eventKey = `${event.orderId}:${event.status}:${event.occurredAt}`;
        if (!notifiedEvents.has(eventKey)) {
          notifiedEvents.add(eventKey);
          toast.info(`${event.orderNumber}: ${getOrderReasonLabel(event.reason)}`);
        }
      };
      socket.on("orders:connected", connected);
      socket.on("order:status", statusChanged);
      disconnect = () => {
        socket.off("orders:connected", connected);
        socket.off("order:status", statusChanged);
        socket.disconnect();
      };
    })();

    return () => {
      lifecycle.active = false;
      disconnect?.();
    };
  }, [getToken, isLoaded, isSignedIn, queryClient]);

  return null;
};
