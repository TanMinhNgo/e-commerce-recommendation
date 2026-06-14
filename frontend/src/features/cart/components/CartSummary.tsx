import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { Cart } from "@/features/cart/types";
import { formatPrice } from "@/utils/formatPrice";

interface CartSummaryProps {
  cart: Cart;
  checkoutLink?: boolean;
}

export const CartSummary = ({ cart, checkoutLink = true }: CartSummaryProps) => (
  <aside className="rounded-xl bg-canvas-cream p-6">
    <h2 className="font-heading text-xl font-medium">Tóm tắt giỏ hàng</h2>
    <dl className="mt-6 space-y-3 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-zinc-600">Sản phẩm ({cart.itemCount})</dt>
        <dd>{formatPrice(cart.subtotal, "en-US", "USD")}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-zinc-600">Giao hàng</dt>
        <dd>Tính khi thanh toán</dd>
      </div>
    </dl>
    <div className="mt-5 flex justify-between border-t pt-5 text-lg font-medium">
      <span>Tạm tính</span>
      <span>{formatPrice(cart.subtotal, "en-US", "USD")}</span>
    </div>
    {checkoutLink ? (
      <Button asChild className="mt-6 w-full" size="lg">
        <Link to="/checkout">Tiếp tục thanh toán</Link>
      </Button>
    ) : null}
  </aside>
);
