import { useQuery } from "@tanstack/react-query";
import { ShoppingBagIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CartItemRow } from "@/features/cart/components/CartItemRow";
import { useCart } from "@/features/cart/hooks/useCart";
import { useCartMutations } from "@/features/cart/hooks/useCartMutations";
import { cartUpsellQueryOptions } from "@/features/recommendations/queries/cartUpsellQuery";
import { formatPrice } from "@/utils/formatPrice";
import { useUIStore } from "@/store/useUIStore";

export const CartDrawer = () => {
  const open = useUIStore((state) => state.cartDrawerOpen);
  const setOpen = useUIStore((state) => state.setCartDrawerOpen);
  const cart = useCart();
  const mutations = useCartMutations();
  const upsell = useQuery({
    ...cartUpsellQueryOptions(3),
    enabled: open && Boolean(cart.data?.items.length),
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="w-[min(100vw,32rem)] sm:max-w-none">
        <SheetHeader className="border-b p-6">
          <SheetTitle className="text-xl">Giỏ hàng</SheetTitle>
          <SheetDescription>
            {cart.data?.itemCount ?? 0} sản phẩm đang chờ bạn.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6">
          {cart.isPending ? (
            <p className="py-10 text-center text-zinc-500">Đang tải giỏ hàng...</p>
          ) : null}
          {cart.data && cart.data.items.length === 0 ? (
            <EmptyState
              description="Khám phá danh mục và thêm sản phẩm bạn yêu thích."
              icon={<ShoppingBagIcon />}
              title="Giỏ hàng đang trống"
            />
          ) : null}
          {cart.data?.items.map((item) => (
            <CartItemRow
              compact
              item={item}
              key={`${item.productId}:${item.variantId ?? ""}`}
              onRemove={() =>
                mutations.remove({
                  productId: item.productId,
                  ...(item.variantId ? { variantId: item.variantId } : {}),
                })
              }
              onUpdate={(quantity) =>
                mutations.update.mutate({
                  productId: item.productId,
                  ...(item.variantId ? { variantId: item.variantId } : {}),
                  quantity,
                })
              }
            />
          ))}
          {upsell.data && upsell.data.length > 0 ? (
            <section className="border-t py-6">
              <h3 className="font-heading text-lg font-medium">Mua kèm phù hợp</h3>
              <div className="mt-4 space-y-3">
                {upsell.data.map((product) => (
                  <Link
                    className="flex min-h-12 items-center justify-between gap-3 rounded-lg bg-zinc-50 px-4 py-3 hover:bg-zinc-100"
                    key={product._id}
                    onClick={() => setOpen(false)}
                    to={`/products/${product.slug}`}
                  >
                    <span className="line-clamp-1 font-medium">{product.name}</span>
                    <span className="shrink-0 text-sm">
                      {formatPrice(
                        product.effectivePrice ?? product.price,
                        "en-US",
                        "USD",
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
        {cart.data && cart.data.items.length > 0 ? (
          <SheetFooter className="border-t bg-white p-6">
            <div className="mb-3 flex items-center justify-between text-base font-medium">
              <span>Tạm tính</span>
              <span>{formatPrice(cart.data.subtotal, "en-US", "USD")}</span>
            </div>
            <Button asChild size="lg">
              <Link onClick={() => setOpen(false)} to="/checkout">
                Thanh toán
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link onClick={() => setOpen(false)} to="/cart">
                Xem giỏ hàng
              </Link>
            </Button>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
};
