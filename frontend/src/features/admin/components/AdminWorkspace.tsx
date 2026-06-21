import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2Icon,
  CreditCardIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  Undo2Icon,
  UsersIcon,
  XCircleIcon,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { ApplicationRole } from "@/features/account/types";
import {
  adminOrdersQueryOptions,
  adminPaymentReviewsQueryOptions,
  adminRefundRequestsQueryOptions,
  adminUsersQueryOptions,
  resolveAdminPaymentReview,
  resolveAdminRefundRequest,
  updateAdminUserRole,
} from "@/features/admin/queries/adminQueries";
import type {
  AdminPaymentReviewOrder,
  AdminUser,
  PaymentReviewAction,
  RefundDecision,
} from "@/features/admin/types";
import { getAdminErrorMessage } from "@/features/admin/utils/adminError";
import type { Order } from "@/features/orders/types";
import { getOrderStatusContent } from "@/features/orders/utils/orderStatus";
import { queryKeys } from "@/lib/queryKeys";
import type { OrderStatus } from "@/types/orderRealtime";
import { formatPrice } from "@/utils/formatPrice";

type PaymentDecision = {
  action: PaymentReviewAction;
  order: AdminPaymentReviewOrder;
} | null;

type RefundDecisionState = {
  decision: RefundDecision;
  order: Order;
} | null;

const orderStatuses: (OrderStatus | "all")[] = [
  "all",
  "payment_review",
  "refund_pending",
  "refund_requested",
  "paid",
  "processing",
  "ready_for_pickup",
  "shipping",
  "delivered",
  "refunded",
  "cancelled",
];

const roles: (ApplicationRole | "all")[] = [
  "all",
  "customer",
  "shop_staff",
  "shipper",
  "admin",
];

const roleLabels: Record<ApplicationRole | "all", string> = {
  all: "Tất cả role",
  admin: "Admin",
  customer: "Customer",
  shipper: "Shipper",
  shop_staff: "Shop staff",
};

const statusLabel = (status: OrderStatus | "all"): string =>
  status === "all" ? "Tất cả trạng thái" : getOrderStatusContent(status).label;

export function AdminWorkspace() {
  const queryClient = useQueryClient();
  const paymentReviews = useQuery(adminPaymentReviewsQueryOptions);
  const refundRequests = useQuery(adminRefundRequestsQueryOptions);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderStatus | "all">("all");
  const [userSearch, setUserSearch] = useState("");
  const [userRole, setUserRole] = useState<ApplicationRole | "all">("all");
  const [paymentDecision, setPaymentDecision] = useState<PaymentDecision>(null);
  const [refundDecision, setRefundDecision] = useState<RefundDecisionState>(null);
  const [note, setNote] = useState("");

  const orders = useQuery(
    adminOrdersQueryOptions({
      limit: 10,
      page: 1,
      search: orderSearch,
      status: orderStatus,
    }),
  );
  const users = useQuery(
    adminUsersQueryOptions({
      limit: 10,
      page: 1,
      role: userRole,
      search: userSearch,
    }),
  );

  const invalidateAdmin = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.admin });
    await queryClient.invalidateQueries({ queryKey: queryKeys.orders });
  };

  const paymentMutation = useMutation({
    mutationFn: resolveAdminPaymentReview,
    onSuccess: async () => {
      await invalidateAdmin();
      setPaymentDecision(null);
      setNote("");
      toast.success("Đã ghi nhận quyết định thanh toán.");
    },
    onError: (error) => toast.error(getAdminErrorMessage(error)),
  });
  const refundMutation = useMutation({
    mutationFn: resolveAdminRefundRequest,
    onSuccess: async () => {
      await invalidateAdmin();
      setRefundDecision(null);
      setNote("");
      toast.success("Đã xử lý yêu cầu hoàn tiền.");
    },
    onError: (error) => toast.error(getAdminErrorMessage(error)),
  });
  const roleMutation = useMutation({
    mutationFn: updateAdminUserRole,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [...queryKeys.admin, "users"] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      toast.success("Đã cập nhật role.");
    },
    onError: (error) => toast.error(getAdminErrorMessage(error)),
  });

  const stats = [
    ["Chờ review thanh toán", paymentReviews.data?.length ?? 0, CreditCardIcon],
    ["Yêu cầu hoàn tiền", refundRequests.data?.length ?? 0, Undo2Icon],
    ["Đơn trong bộ lọc", orders.data?.meta?.total ?? 0, CheckCircle2Icon],
    ["Người dùng", users.data?.meta?.total ?? 0, UsersIcon],
  ] satisfies [string, number, LucideIcon][];

  return (
    <main className="px-4 py-6 md:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="outline">Admin only</Badge>
          <h1 className="font-heading mt-3 text-3xl font-medium">
            Bảng điều hành quản trị
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            Xử lý thanh toán cần kiểm tra, duyệt yêu cầu hoàn tiền từ shop và
            quản lý role người dùng. Backend vẫn là nguồn kiểm tra quyền và trạng
            thái cuối cùng.
          </p>
        </div>
        <Button
          disabled={paymentReviews.isFetching || refundRequests.isFetching}
          onClick={() => void invalidateAdmin()}
          type="button"
          variant="outline"
        >
          <RefreshCwIcon
            className={paymentReviews.isFetching || refundRequests.isFetching ? "animate-spin" : ""}
          />
          Làm mới
        </Button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, count, Icon]) => (
          <article className="rounded-xl border bg-white p-5" key={label}>
            <Icon className="size-5 text-zinc-500" />
            <p className="mt-5 text-sm text-zinc-500">{label}</p>
            <p className="mt-1 font-heading text-3xl font-medium">{count}</p>
          </article>
        ))}
      </div>

      <Tabs className="mt-6" defaultValue="reviews">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger className="min-h-10 px-3" value="reviews">
            Queue quyết định
          </TabsTrigger>
          <TabsTrigger className="min-h-10 px-3" value="orders">
            Theo dõi đơn
          </TabsTrigger>
          <TabsTrigger className="min-h-10 px-3" value="users">
            Role người dùng
          </TabsTrigger>
        </TabsList>

        <TabsContent className="mt-5 space-y-5" value="reviews">
          <PaymentReviewQueue
            isLoading={paymentReviews.isPending}
            orders={paymentReviews.data ?? []}
            onDecision={(order, action) => {
              setPaymentDecision({ action, order });
              setNote("");
            }}
          />
          <RefundRequestQueue
            isLoading={refundRequests.isPending}
            orders={refundRequests.data ?? []}
            onDecision={(order, decision) => {
              setRefundDecision({ decision, order });
              setNote("");
            }}
          />
        </TabsContent>

        <TabsContent className="mt-5" value="orders">
          <section className="rounded-xl border bg-white">
            <div className="grid gap-3 border-b p-5 lg:grid-cols-[1fr_14rem]">
              <div>
                <Label htmlFor="admin-order-search">Tìm đơn</Label>
                <div className="relative mt-2">
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
                  <Input
                    className="pl-9"
                    id="admin-order-search"
                    onChange={(event) => setOrderSearch(event.target.value)}
                    placeholder="Mã đơn hoặc email"
                    value={orderSearch}
                  />
                </div>
              </div>
              <div>
                <Label>Trạng thái</Label>
                <Select
                  onValueChange={(value) => setOrderStatus(value as OrderStatus | "all")}
                  value={orderStatus}
                >
                  <SelectTrigger className="mt-2 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {orderStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {statusLabel(status)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <OrderList isLoading={orders.isPending} orders={orders.data?.data ?? []} />
          </section>
        </TabsContent>

        <TabsContent className="mt-5" value="users">
          <section className="rounded-xl border bg-white">
            <div className="grid gap-3 border-b p-5 lg:grid-cols-[1fr_14rem]">
              <div>
                <Label htmlFor="admin-user-search">Tìm người dùng</Label>
                <div className="relative mt-2">
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
                  <Input
                    className="pl-9"
                    id="admin-user-search"
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Email, tên hoặc Clerk ID"
                    value={userSearch}
                  />
                </div>
              </div>
              <div>
                <Label>Role</Label>
                <Select
                  onValueChange={(value) => setUserRole(value as ApplicationRole | "all")}
                  value={userRole}
                >
                  <SelectTrigger className="mt-2 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role} value={role}>
                        {roleLabels[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <UserList
              isLoading={users.isPending}
              onRoleChange={(user, role) =>
                roleMutation.mutate({ clerkId: user.clerkId, role })
              }
              pendingClerkId={roleMutation.variables?.clerkId}
              users={users.data?.data ?? []}
            />
          </section>
        </TabsContent>
      </Tabs>

      <DecisionDialog
        description={
          paymentDecision?.action === "fulfill"
            ? "Admin xác nhận thanh toán hợp lệ và đưa đơn về hàng đợi fulfillment."
            : "Admin chuyển thanh toán đã thu sang luồng hoàn tiền. Stripe refund sẽ do backend thực hiện."
        }
        disabled={note.trim().length < 3 || paymentMutation.isPending}
        note={note}
        onNoteChange={setNote}
        onOpenChange={(open) => !open && setPaymentDecision(null)}
        onSubmit={() =>
          paymentDecision &&
          paymentMutation.mutate({
            action: paymentDecision.action,
            note: note.trim(),
            orderId: paymentDecision.order._id,
          })
        }
        open={Boolean(paymentDecision)}
        title={`Quyết định thanh toán ${paymentDecision?.order.orderNumber ?? ""}`}
      />

      <DecisionDialog
        description={
          refundDecision?.decision === "approve"
            ? "Admin phê duyệt yêu cầu hoàn tiền từ shop và backend sẽ bắt đầu refund qua Stripe."
            : "Admin từ chối yêu cầu, đơn quay lại trạng thái fulfillment trước đó."
        }
        disabled={note.trim().length < 3 || refundMutation.isPending}
        note={note}
        onNoteChange={setNote}
        onOpenChange={(open) => !open && setRefundDecision(null)}
        onSubmit={() =>
          refundDecision &&
          refundMutation.mutate({
            decision: refundDecision.decision,
            note: note.trim(),
            orderId: refundDecision.order._id,
          })
        }
        open={Boolean(refundDecision)}
        title={`Xử lý hoàn tiền ${refundDecision?.order.orderNumber ?? ""}`}
      />
    </main>
  );
}

function PaymentReviewQueue({
  isLoading,
  onDecision,
  orders,
}: {
  isLoading: boolean;
  onDecision: (order: AdminPaymentReviewOrder, action: PaymentReviewAction) => void;
  orders: AdminPaymentReviewOrder[];
}) {
  return (
    <QueueSection
      emptyText="Không có thanh toán cần review."
      isLoading={isLoading}
      title="Payment review"
    >
      {orders.map((order) => (
        <OrderDecisionRow key={order._id} order={order}>
          <Button onClick={() => onDecision(order, "fulfill")} type="button">
            <CheckCircle2Icon /> Fulfill
          </Button>
          <Button
            onClick={() => onDecision(order, "refund")}
            type="button"
            variant="outline"
          >
            <Undo2Icon /> Refund
          </Button>
        </OrderDecisionRow>
      ))}
    </QueueSection>
  );
}

function RefundRequestQueue({
  isLoading,
  onDecision,
  orders,
}: {
  isLoading: boolean;
  onDecision: (order: Order, decision: RefundDecision) => void;
  orders: Order[];
}) {
  return (
    <QueueSection
      emptyText="Không có yêu cầu hoàn tiền từ shop."
      isLoading={isLoading}
      title="Refund requests"
    >
      {orders.map((order) => (
        <OrderDecisionRow key={order._id} order={order}>
          <Button onClick={() => onDecision(order, "approve")} type="button">
            <CheckCircle2Icon /> Duyệt
          </Button>
          <Button
            onClick={() => onDecision(order, "reject")}
            type="button"
            variant="outline"
          >
            <XCircleIcon /> Từ chối
          </Button>
        </OrderDecisionRow>
      ))}
    </QueueSection>
  );
}

function QueueSection({
  children,
  emptyText,
  isLoading,
  title,
}: {
  children: ReactNode;
  emptyText: string;
  isLoading: boolean;
  title: string;
}) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <section className="overflow-hidden rounded-xl border bg-white">
      <div className="border-b px-5 py-4">
        <h2 className="font-heading text-xl font-medium">{title}</h2>
      </div>
      <div className="divide-y">
        {isLoading ? <LoadingRows /> : hasChildren ? children : <EmptyQueue text={emptyText} />}
      </div>
    </section>
  );
}

function OrderDecisionRow({
  children,
  order,
}: {
  children: ReactNode;
  order: Order;
}) {
  return (
    <article className="grid gap-4 p-5 lg:grid-cols-[1fr_auto]">
      <OrderSummary order={order} />
      <div className="flex flex-wrap items-start gap-2 lg:justify-end">{children}</div>
    </article>
  );
}

function OrderList({
  isLoading,
  orders,
}: {
  isLoading: boolean;
  orders: Order[];
}) {
  if (isLoading) {
    return <LoadingRows />;
  }
  if (orders.length === 0) {
    return <EmptyQueue text="Không có đơn phù hợp bộ lọc." />;
  }
  return (
    <div className="divide-y">
      {orders.map((order) => (
        <article className="p-5" key={order._id}>
          <OrderSummary order={order} />
        </article>
      ))}
    </div>
  );
}

function OrderSummary({ order }: { order: Order }) {
  const status = getOrderStatusContent(order.status);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-heading text-lg font-medium">{order.orderNumber}</h3>
        <Badge variant="outline">{status.label}</Badge>
        {order.paymentStatus ? <Badge variant="secondary">{order.paymentStatus}</Badge> : null}
      </div>
      <p className="mt-2 text-sm text-zinc-500">
        {order.email} · {order.items.length} dòng hàng ·{" "}
        {new Date(order.updatedAt).toLocaleString("vi-VN")}
      </p>
      <p className="mt-3 font-medium">
        {formatPrice(order.total, "vi-VN", order.currency.toUpperCase())}
      </p>
      {order.refundRequest?.reason ? (
        <p className="mt-2 text-sm text-zinc-600">
          Lý do hoàn tiền: {order.refundRequest.reason}
        </p>
      ) : null}
      {order.paymentReview?.note ? (
        <p className="mt-2 text-sm text-zinc-600">
          Ghi chú review: {order.paymentReview.note}
        </p>
      ) : null}
    </div>
  );
}

function UserList({
  isLoading,
  onRoleChange,
  pendingClerkId,
  users,
}: {
  isLoading: boolean;
  onRoleChange: (user: AdminUser, role: ApplicationRole) => void;
  pendingClerkId?: string;
  users: AdminUser[];
}) {
  if (isLoading) {
    return <LoadingRows />;
  }
  if (users.length === 0) {
    return <EmptyQueue text="Không có người dùng phù hợp bộ lọc." />;
  }
  return (
    <div className="divide-y">
      {users.map((user) => (
        <article className="grid gap-4 p-5 lg:grid-cols-[1fr_14rem]" key={user._id}>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-heading text-lg font-medium">
                {[user.firstName, user.lastName].filter(Boolean).join(" ") ||
                  (user.email ?? user.clerkId)}
              </h3>
              <Badge variant={user.role === "admin" ? "default" : "outline"}>
                {roleLabels[user.role]}
              </Badge>
            </div>
            <p className="mt-2 break-all text-sm text-zinc-500">
              {user.email ?? "Chưa có email"} · {user.clerkId}
            </p>
          </div>
          <Select
            disabled={pendingClerkId === user.clerkId}
            onValueChange={(value) => onRoleChange(user, value as ApplicationRole)}
            value={user.role}
          >
            <SelectTrigger className="w-full">
              <ShieldCheckIcon className="size-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {roles.filter((role) => role !== "all").map((role) => (
                <SelectItem key={role} value={role}>
                  {roleLabels[role]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </article>
      ))}
    </div>
  );
}

function DecisionDialog({
  description,
  disabled,
  note,
  onNoteChange,
  onOpenChange,
  onSubmit,
  open,
  title,
}: {
  description: string;
  disabled: boolean;
  note: string;
  onNoteChange: (value: string) => void;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
  open: boolean;
  title: string;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <div>
          <Label htmlFor="admin-decision-note">Ghi chú bắt buộc</Label>
          <Textarea
            className="mt-2 min-h-32"
            id="admin-decision-note"
            maxLength={1000}
            onChange={(event) => onNoteChange(event.target.value)}
            value={note}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Hủy</AlertDialogCancel>
          <AlertDialogAction disabled={disabled} onClick={onSubmit}>
            Xác nhận
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3 p-5" role="status">
      {Array.from({ length: 3 }).map((_, index) => (
        <div className="h-20 animate-pulse rounded-lg bg-zinc-100" key={index} />
      ))}
    </div>
  );
}

function EmptyQueue({ text }: { text: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <CheckCircle2Icon className="mx-auto size-8 text-zinc-400" />
      <p className="mt-4 font-medium">{text}</p>
    </div>
  );
}
