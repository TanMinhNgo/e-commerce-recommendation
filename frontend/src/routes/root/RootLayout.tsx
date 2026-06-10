import { Outlet, useNavigation } from "react-router-dom";
import { RoutePendingSkeleton } from "@/components/feedback/RoutePendingSkeleton";
import { GuestCartMergeProvider } from "@/components/providers/GuestCartMergeProvider";

export function RootLayout() {
  const navigation = useNavigation();

  return (
    <>
      <GuestCartMergeProvider />
      {navigation.state === "loading" ? (
        <RoutePendingSkeleton pathname={navigation.location.pathname} />
      ) : null}
      <Outlet />
    </>
  );
}
