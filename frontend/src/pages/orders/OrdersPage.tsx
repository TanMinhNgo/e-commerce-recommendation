import { useQuery } from "@tanstack/react-query";
import { PackageIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { OrderCard } from "@/features/orders/components/OrderCard";
import { ordersQueryOptions } from "@/features/orders/queries/orderQueries";

export function OrdersPage() {
  const orders = useQuery(ordersQueryOptions);

  return (
    <StorefrontShell>
      <main className="bg-white px-6 py-14 text-black md:py-20">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm text-zinc-500">Lịch sử mua sắm</p>
          <h1 className="font-display text-display-lg mt-3">Đơn hàng của bạn.</h1>
          <section className="mt-12 rounded-xl border p-6 md:p-8">
            {orders.isPending ? (
              <p className="py-16 text-center text-zinc-500">Đang tải đơn hàng...</p>
            ) : null}
            {orders.isError ? (
              <ErrorState
                description="Không thể tải danh sách đơn hàng."
                onRetry={() => void orders.refetch()}
                retryLabel="Thử lại"
                title="Đơn hàng chưa sẵn sàng"
              />
            ) : null}
            {orders.data?.length === 0 ? (
              <>
                <EmptyState
                  description="Các đơn của tài khoản hoặc phiên khách hiện tại sẽ xuất hiện tại đây."
                  icon={<PackageIcon />}
                  title="Chưa có đơn hàng"
                />
                <div className="text-center">
                  <Button asChild>
                    <Link to="/products">Bắt đầu mua sắm</Link>
                  </Button>
                </div>
              </>
            ) : null}
            {orders.data?.map((order) => (
              <OrderCard key={order._id} order={order} />
            ))}
          </section>
        </div>
      </main>
    </StorefrontShell>
  );
}
