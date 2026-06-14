import { Link } from "react-router-dom";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";

export function CheckoutCancelPage() {
  return (
    <StorefrontShell>
      <main className="bg-white px-6 py-24 text-center text-black">
        <h1 className="font-display text-display-lg">Thanh toán đã được hủy.</h1>
        <p className="mx-auto mt-5 max-w-xl text-zinc-600">
          Đơn chưa được đánh dấu thanh toán. Bạn có thể quay lại giỏ hoặc tiếp tục
          cùng lần thanh toán hiện tại.
        </p>
        <div className="mt-9 flex justify-center gap-3">
          <Button asChild>
            <Link to="/checkout">Thử lại</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/cart">Về giỏ hàng</Link>
          </Button>
        </div>
      </main>
    </StorefrontShell>
  );
}
