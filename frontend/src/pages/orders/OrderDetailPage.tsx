import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ErrorState } from "@/components/feedback/ErrorState";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { OrderStatusBadge } from "@/features/orders/components/OrderStatusBadge";
import { OrderTimeline } from "@/features/orders/components/OrderTimeline";
import { orderDetailQueryOptions } from "@/features/orders/queries/orderQueries";
import { formatPrice } from "@/utils/formatPrice";

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const order = useQuery(orderDetailQueryOptions(id));

  if (order.isError) {
    return (
      <StorefrontShell>
        <main className="bg-white text-black">
          <ErrorState
            description="Đơn hàng không tồn tại hoặc không thuộc phiên hiện tại."
            onRetry={() => void order.refetch()}
            retryLabel="Thử lại"
            title="Không thể mở đơn hàng"
          />
        </main>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell>
      <main className="bg-white px-6 py-14 text-black md:py-20">
        <div className="mx-auto max-w-6xl">
          {order.isPending ? (
            <p className="py-20 text-center text-zinc-500">Đang tải đơn hàng...</p>
          ) : null}
          {order.data ? (
            <>
              <Link className="text-sm text-zinc-500 hover:text-black" to="/orders">
                Quay lại danh sách
              </Link>
              <div className="mt-6 flex flex-wrap items-start justify-between gap-5 border-b pb-8">
                <div>
                  <p className="text-sm text-zinc-500">Mã đơn hàng</p>
                  <h1 className="font-display mt-2 text-4xl md:text-6xl">
                    {order.data.orderNumber}
                  </h1>
                </div>
                <OrderStatusBadge status={order.data.status} />
              </div>
              <div className="grid gap-12 py-10 lg:grid-cols-[1fr_360px]">
                <div>
                  <h2 className="font-heading text-xl font-medium">Sản phẩm</h2>
                  <div className="mt-5 divide-y">
                    {order.data.items.map((item) => (
                      <article
                        className="flex items-start justify-between gap-5 py-5"
                        key={`${item.productId}:${item.variantId ?? ""}`}
                      >
                        <div>
                          <Link className="font-medium hover:underline" to={`/products/${item.slug}`}>
                            {item.name}
                          </Link>
                          <p className="mt-1 text-sm text-zinc-500">
                            {item.variantName ? `${item.variantName} · ` : ""}
                            Số lượng {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium">
                          {formatPrice(
                            item.lineTotal,
                            "en-US",
                            order.data.currency.toUpperCase(),
                          )}
                        </p>
                      </article>
                    ))}
                  </div>
                  <div className="mt-10 rounded-xl bg-canvas-cream p-6">
                    <h2 className="font-heading text-xl font-medium">Giao đến</h2>
                    <p className="mt-4 font-medium">{order.data.shippingAddress.fullName}</p>
                    <p className="mt-1 leading-6 text-zinc-600">
                      {order.data.shippingAddress.line1}
                      {order.data.shippingAddress.line2
                        ? `, ${order.data.shippingAddress.line2}`
                        : ""}
                      <br />
                      {order.data.shippingAddress.city}, {order.data.shippingAddress.state}{" "}
                      {order.data.shippingAddress.postalCode}
                      <br />
                      {order.data.shippingAddress.country}
                    </p>
                  </div>
                </div>
                <div className="space-y-10">
                  <OrderTimeline order={order.data} />
                  <aside className="rounded-xl border p-6">
                    <h2 className="font-heading text-xl font-medium">Thanh toán</h2>
                    <dl className="mt-5 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <dt>Giá gốc</dt>
                        <dd>{formatPrice(order.data.originalSubtotal, "en-US", "USD")}</dd>
                      </div>
                      <div className="flex justify-between text-emerald-700">
                        <dt>Giảm giá sản phẩm</dt>
                        <dd>-{formatPrice(order.data.productDiscount, "en-US", "USD")}</dd>
                      </div>
                      <div className="flex justify-between text-emerald-700">
                        <dt>Voucher</dt>
                        <dd>-{formatPrice(order.data.discount, "en-US", "USD")}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt>Giao hàng</dt>
                        <dd>{formatPrice(order.data.shipping, "en-US", "USD")}</dd>
                      </div>
                    </dl>
                    <div className="mt-5 flex justify-between border-t pt-5 text-lg font-medium">
                      <span>Tổng cộng</span>
                      <span>{formatPrice(order.data.total, "en-US", "USD")}</span>
                    </div>
                  </aside>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </main>
    </StorefrontShell>
  );
}
