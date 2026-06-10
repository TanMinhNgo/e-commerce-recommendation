import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "@/routes/root/RootLayout";
import { RouteErrorBoundary } from "@/components/feedback/RouteErrorBoundary";
import { RoutePendingSkeleton } from "@/components/feedback/RoutePendingSkeleton";

export const router = createBrowserRouter([
  {
    id: "root",
    path: "/",
    Component: RootLayout,
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: () => <RoutePendingSkeleton pathname="/" />,
    children: [
      {
        index: true,
        lazy: () => import("@/routes/home/route"),
      },
      {
        path: "products",
        lazy: () => import("@/routes/products/route"),
      },
      {
        path: "cart",
        lazy: () => import("@/routes/cart/route"),
      },
      {
        path: "checkout",
        lazy: () => import("@/routes/checkout/route"),
      },
      {
        path: "orders",
        lazy: () => import("@/routes/orders/route"),
      },
      {
        path: "account",
        lazy: () => import("@/routes/account/route"),
      },
      {
        path: "shop",
        lazy: () => import("@/routes/shop/route"),
      },
      {
        path: "shipper",
        lazy: () => import("@/routes/shipper/route"),
      },
      {
        path: "admin",
        lazy: () => import("@/routes/admin/route"),
      },
      {
        path: "sign-in/*",
        lazy: () => import("@/routes/auth/sign-in/route"),
      },
      {
        path: "sign-up/*",
        lazy: () => import("@/routes/auth/sign-up/route"),
      },
      {
        path: "*",
        lazy: () => import("@/routes/not-found/route"),
      },
    ],
  },
]);
