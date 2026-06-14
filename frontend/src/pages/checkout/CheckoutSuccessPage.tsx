import { CircleCheckIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { useCheckoutStore } from "@/features/checkout/store/useCheckoutStore";
import { queryKeys } from "@/lib/queryKeys";

export function CheckoutSuccessPage() {
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const sessionId = params.get("session_id");
  const orderId = sessionStorage.getItem("shoppy.last-checkout-order");
  const reset = useCheckoutStore((state) => state.reset);

  useEffect(() => {
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.cart }),
      queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
    ]);
  }, [queryClient]);

  return (
    <StorefrontShell>
      <main className="bg-white px-6 py-24 text-center text-black">
        <CircleCheckIcon className="mx-auto size-14" strokeWidth={1.5} />
        <h1 className="font-display text-display-lg mt-7">Stripe đã nhận thanh toán.</h1>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-zinc-600">
          Trạng thái đơn hàng sẽ được cập nhật sau khi backend xác minh webhook từ
          Stripe. Trang này không tự đánh dấu đơn đã thanh toán.
        </p>
        {sessionId ? (
          <p className="mx-auto mt-5 max-w-lg break-all font-mono text-xs text-zinc-500">
            Session: {sessionId}
          </p>
        ) : null}
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Button asChild onClick={reset}>
            <Link to={orderId ? `/orders/${orderId}` : "/orders"}>
              Theo dõi đơn hàng
            </Link>
          </Button>
          <Button asChild onClick={reset} variant="outline">
            <Link to="/products">Tiếp tục mua sắm</Link>
          </Button>
        </div>
      </main>
    </StorefrontShell>
  );
}
