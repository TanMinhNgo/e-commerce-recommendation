import { useQuery } from "@tanstack/react-query";
import { ShoppingBagIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { CartItemRow } from "@/features/cart/components/CartItemRow";
import { CartSummary } from "@/features/cart/components/CartSummary";
import { useCart } from "@/features/cart/hooks/useCart";
import { useCartMutations } from "@/features/cart/hooks/useCartMutations";
import { ProductGrid } from "@/features/products/components/ProductGrid";
import { cartUpsellQueryOptions } from "@/features/recommendations/queries/cartUpsellQuery";

export function CartPage() {
  const cart = useCart();
  const mutations = useCartMutations();
  const upsell = useQuery({
    ...cartUpsellQueryOptions(4),
    enabled: Boolean(cart.data?.items.length),
  });

  return (
    <StorefrontShell>
      <main className="bg-white px-6 py-14 text-black md:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-5 border-b pb-8">
            <div>
              <p className="text-sm text-zinc-500">Giỏ hàng của bạn</p>
              <h1 className="font-display text-display-lg mt-3">Sẵn sàng thanh toán.</h1>
            </div>
            {cart.data && cart.data.items.length > 0 ? (
              <Button
                disabled={mutations.clear.isPending}
                onClick={() => mutations.clear.mutate(undefined)}
                variant="outline"
              >
                Xóa toàn bộ
              </Button>
            ) : null}
          </div>
          {cart.isPending ? (
            <p className="py-20 text-center text-zinc-500">Đang tải giỏ hàng...</p>
          ) : null}
          {cart.isError ? (
            <ErrorState
              description="Không thể tải giỏ hàng hiện tại."
              onRetry={() => void cart.refetch()}
              retryLabel="Thử lại"
              title="Giỏ hàng chưa sẵn sàng"
            />
          ) : null}
          {cart.data && cart.data.items.length === 0 ? (
            <div className="py-12">
              <EmptyState
                description="Danh mục Shoppy đang có nhiều sản phẩm mới dành cho bạn."
                icon={<ShoppingBagIcon />}
                title="Giỏ hàng đang trống"
              />
              <div className="text-center">
                <Button asChild>
                  <Link to="/products">Tiếp tục mua sắm</Link>
                </Button>
              </div>
            </div>
          ) : null}
          {cart.data && cart.data.items.length > 0 ? (
            <>
              <div className="grid gap-12 py-10 lg:grid-cols-[1fr_360px] lg:items-start">
                <section>
                  {cart.data.items.map((item) => (
                    <CartItemRow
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
                </section>
                <CartSummary cart={cart.data} />
              </div>
              {upsell.data && upsell.data.length > 0 ? (
                <section className="border-t py-16">
                  <h2 className="font-display text-display-lg mb-10">
                    Hoàn thiện giỏ hàng
                  </h2>
                  <ProductGrid impression="cart-upsell" products={upsell.data} />
                </section>
              ) : null}
            </>
          ) : null}
        </div>
      </main>
    </StorefrontShell>
  );
}
