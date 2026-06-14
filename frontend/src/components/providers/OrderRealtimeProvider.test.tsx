import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderStatusEvent } from "@/types/orderRealtime";

const useAuth = vi.fn();
const createOrderSocket = vi.fn();
const toastInfo = vi.fn();

vi.mock("@clerk/react", () => ({ useAuth }));
vi.mock("@/lib/env", () => ({
  clientEnv: { VITE_API_URL: "http://localhost:4000/api/v1" },
}));
vi.mock("@/lib/guestSession", () => ({
  guestSessionManager: {
    getValidSession: vi.fn().mockResolvedValue({
      sessionToken: "signed-guest-token",
    }),
  },
}));
vi.mock("@/lib/orderSocket", () => ({ createOrderSocket }));
vi.mock("sonner", () => ({ toast: { info: toastInfo } }));

describe("OrderRealtimeProvider", () => {
  beforeEach(() => {
    useAuth.mockReset();
    createOrderSocket.mockReset();
    toastInfo.mockReset();
  });

  it("invalidates active queries after reconnect and deduplicates status toasts", async () => {
    const handlers = new Map<string, (event: never) => void>();
    const socket = {
      on: vi.fn((event: string, handler: (payload: never) => void) => {
        handlers.set(event, handler);
      }),
      off: vi.fn(),
      disconnect: vi.fn(),
    };
    createOrderSocket.mockReturnValue(socket);
    useAuth.mockReturnValue({
      getToken: vi.fn().mockResolvedValue("clerk-token"),
      isLoaded: true,
      isSignedIn: true,
    });
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { OrderRealtimeProvider } = await import(
      "@/components/providers/OrderRealtimeProvider"
    );

    render(<OrderRealtimeProvider />, { wrapper });
    await waitFor(() => expect(createOrderSocket).toHaveBeenCalled());

    handlers.get("orders:connected")?.(undefined as never);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["orders"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["shop-staff"] });

    const event: OrderStatusEvent = {
      orderId: "507f1f77bcf86cd799439011",
      orderNumber: "ORD-1",
      status: "shipping",
      reason: "picked_up",
      occurredAt: "2026-06-15T00:00:00.000Z",
    };
    handlers.get("order:status")?.(event as never);
    handlers.get("order:status")?.(event as never);

    expect(toastInfo).toHaveBeenCalledTimes(1);
  });
});
