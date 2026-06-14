import { Outlet, useNavigation } from "react-router-dom";
import { RoutePendingSkeleton } from "@/components/feedback/RoutePendingSkeleton";
import { GuestCartMergeProvider } from "@/components/providers/GuestCartMergeProvider";
import { CartDrawer } from "@/features/cart/components/CartDrawer";
import { OrderRealtimeProvider } from "@/components/providers/OrderRealtimeProvider";

export function RootLayout() {
  const navigation = useNavigation();

  return (
    <>
      <GuestCartMergeProvider />
      <OrderRealtimeProvider />
      <CartDrawer />
      {navigation.state === "loading" ? (
        <RoutePendingSkeleton pathname={navigation.location.pathname} />
      ) : null}
      <Outlet />
    </>
  );
}
