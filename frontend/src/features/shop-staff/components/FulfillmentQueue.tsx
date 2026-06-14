import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Clock3Icon,
  PackageCheckIcon,
  RefreshCwIcon,
  TruckIcon,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getOrderStatusContent } from "@/features/orders/utils/orderStatus";
import {
  assignStaffOrderShipper,
  requestStaffOrderRefund,
  staffOrdersQueryOptions,
  updateStaffOrderStatus,
} from "@/features/shop-staff/queries/shopStaffQueries";
import type { StaffOrder } from "@/features/shop-staff/types";
import { queryKeys } from "@/lib/queryKeys";
import { formatPrice } from "@/utils/formatPrice";
import { getStaffErrorMessage } from "@/features/shop-staff/utils/staffError";

type StatusAction = {
  order: StaffOrder;
  status: "processing" | "ready_for_pickup";
} | null;

export function FulfillmentQueue() {
  const queryClient = useQueryClient();
  const orders = useQuery(staffOrdersQueryOptions);
  const [statusAction, setStatusAction] = useState<StatusAction>(null);
  const [shipperOrder, setShipperOrder] = useState<StaffOrder | null>(null);
  const [refundOrder, setRefundOrder] = useState<StaffOrder | null>(null);
  const [shipperId, setShipperId] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const refresh = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.shopStaff });
  };

  const statusMutation = useMutation({
    mutationFn: updateStaffOrderStatus,
    onSuccess: async () => {
      await refresh();
      setStatusAction(null);
      toast.success("Đã cập nhật trạng thái đơn.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });
  const shipperMutation = useMutation({
    mutationFn: assignStaffOrderShipper,
    onSuccess: async () => {
      await refresh();
      setShipperOrder(null);
      setShipperId("");
      toast.success("Đã gán shipper.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });
  const refundMutation = useMutation({
    mutationFn: requestStaffOrderRefund,
    onSuccess: async () => {
      await refresh();
      setRefundOrder(null);
      setRefundReason("");
      toast.success("Đã gửi yêu cầu hoàn tiền tới admin.");
    },
    onError: (error) => toast.error(getStaffErrorMessage(error)),
  });

  const counts = {
    paid: orders.data?.filter((order) => order.status === "paid").length ?? 0,
    processing:
      orders.data?.filter((order) => order.status === "processing").length ?? 0,
    ready:
      orders.data?.filter((order) => order.status === "ready_for_pickup").length ?? 0,
  };

  return (
    <section>
      <div className="grid gap-4 sm:grid-cols-3">
        {([
          ["Chờ xác nhận", counts.paid, Clock3Icon],
          ["Đang chuẩn bị", counts.processing, RefreshCwIcon],
          ["Sẵn sàng lấy", counts.ready, PackageCheckIcon],
        ] satisfies [string, number, LucideIcon][]).map(([label, count, Icon]) => (
          <article className="rounded-xl border bg-white p-5" key={label}>
            <Icon className="size-5 text-zinc-500" />
            <p className="mt-5 text-sm text-zinc-500">{label}</p>
            <p className="mt-1 font-heading text-3xl font-medium">{count}</p>
          </article>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4">
          <div>
            <h2 className="font-heading text-xl font-medium">Hàng đợi fulfillment</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Cũ nhất trước. Dữ liệu tự làm mới khi có sự kiện đơn hàng.
            </p>
          </div>
          <Button
            disabled={orders.isFetching}
            onClick={() => void orders.refetch()}
            type="button"
            variant="outline"
          >
            <RefreshCwIcon className={orders.isFetching ? "animate-spin" : ""} />
            Làm mới
          </Button>
        </div>
        <div className="divide-y">
          {orders.data?.map((order) => (
            <article className="p-5 md:p-6" key={order._id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-heading text-lg font-medium">
                      {order.orderNumber}
                    </h3>
                    <Badge variant="outline">
                      {getOrderStatusContent(order.status).label}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-zinc-500">
                    {order.email} · {order.items.length} dòng hàng ·{" "}
                    {new Date(order.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
                <p className="font-medium">
                  {formatPrice(order.total, "vi-VN", order.currency.toUpperCase())}
                </p>
              </div>
              <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  {order.items.map((item, index) => (
                    <p
                      className="text-zinc-600"
                      key={`${item.productId}-${String(index)}`}
                    >
                      <span className="font-medium text-black">{item.quantity}×</span>{" "}
                      {item.name}
                      {item.variantName ? ` · ${item.variantName}` : ""}
                    </p>
                  ))}
                  <p className="sm:col-span-2">
                    <span className="text-zinc-500">Giao đến:</span>{" "}
                    {order.shippingAddress.fullName}, {order.shippingAddress.line1},{" "}
                    {order.shippingAddress.city}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {order.status === "paid" ? (
                    <Button
                      onClick={() => setStatusAction({ order, status: "processing" })}
                      type="button"
                    >
                      Xác nhận xử lý
                    </Button>
                  ) : null}
                  {order.status === "processing" ? (
                    <Button
                      onClick={() =>
                        setStatusAction({ order, status: "ready_for_pickup" })
                      }
                      type="button"
                    >
                      Đã đóng gói
                    </Button>
                  ) : null}
                  {order.status === "ready_for_pickup" ? (
                    <Button
                      onClick={() => setShipperOrder(order)}
                      type="button"
                      variant="outline"
                    >
                      <TruckIcon /> Gán shipper
                    </Button>
                  ) : null}
                  {["paid", "processing", "ready_for_pickup"].includes(order.status) ? (
                    <Button
                      onClick={() => setRefundOrder(order)}
                      type="button"
                      variant="outline"
                    >
                      Yêu cầu hoàn tiền
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
          {!orders.isPending && orders.data?.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <PackageCheckIcon className="mx-auto size-8 text-zinc-400" />
              <p className="mt-4 font-medium">Không có đơn cần xử lý.</p>
              <p className="mt-1 text-sm text-zinc-500">Hàng đợi đang trống.</p>
            </div>
          ) : null}
          {orders.isError ? (
            <p className="p-6 text-sm text-red-600">{orders.error.message}</p>
          ) : null}
        </div>
      </div>

      <AlertDialog
        open={Boolean(statusAction)}
        onOpenChange={(open) => !open && setStatusAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận chuyển trạng thái?</AlertDialogTitle>
            <AlertDialogDescription>
              {statusAction?.status === "processing"
                ? "Đơn sẽ được đánh dấu đang chuẩn bị."
                : "Đơn sẽ được đánh dấu sẵn sàng cho shipper nhận."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => statusAction && statusMutation.mutate({
                orderId: statusAction.order._id,
                status: statusAction.status,
              })}
            >
              Xác nhận
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(shipperOrder)}
        onOpenChange={(open) => !open && setShipperOrder(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gán shipper cho {shipperOrder?.orderNumber}</DialogTitle>
          </DialogHeader>
          <div>
            <Label htmlFor="shipper-id">Clerk shipper ID</Label>
            <Input
              className="mt-2"
              id="shipper-id"
              onChange={(event) => setShipperId(event.target.value)}
              placeholder="user_..."
              value={shipperId}
            />
            <p className="mt-2 text-sm text-amber-700">
              Backend chưa có API tìm shipper active. ID sẽ được backend xác minh
              trước khi gán.
            </p>
            <Button
              className="mt-5 w-full"
              disabled={!shipperId.trim() || shipperMutation.isPending}
              onClick={() =>
                shipperOrder &&
                shipperMutation.mutate({
                  orderId: shipperOrder._id,
                  shipperId: shipperId.trim(),
                })
              }
              type="button"
            >
              Gán shipper
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(refundOrder)}
        onOpenChange={(open) => !open && setRefundOrder(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yêu cầu hoàn tiền {refundOrder?.orderNumber}</DialogTitle>
          </DialogHeader>
          <div>
            <Label htmlFor="refund-reason">Lý do</Label>
            <Textarea
              className="mt-2 min-h-32"
              id="refund-reason"
              maxLength={1000}
              onChange={(event) => setRefundReason(event.target.value)}
              value={refundReason}
            />
            <Button
              className="mt-5 w-full"
              disabled={refundReason.trim().length < 3 || refundMutation.isPending}
              onClick={() =>
                refundOrder &&
                refundMutation.mutate({
                  orderId: refundOrder._id,
                  reason: refundReason.trim(),
                })
              }
              type="button"
            >
              Gửi tới admin
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
