import type { ApplicationRole } from "@/features/account/types";
import type { Order } from "@/features/orders/types";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  requestId?: string;
}

export interface AdminPayment {
  _id: string;
  orderId: string;
  status: "pending" | "paid" | "failed" | "refund_pending" | "refunded";
  provider: string;
  checkoutSessionId?: string | null;
  paymentIntentId?: string | null;
  refundId?: string | null;
  refundAttempt?: number;
  refundFailureReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AdminPaymentReviewOrder = Order & {
  payment: AdminPayment | null;
};

export interface AdminUser {
  _id: string;
  clerkId: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
  role: ApplicationRole;
  createdAt: string;
  updatedAt: string;
}

export type PaymentReviewAction = "fulfill" | "refund";
export type RefundDecision = "approve" | "reject";

export interface AdminOrderFilters {
  page: number;
  limit: number;
  search?: string;
  status?: Order["status"] | "all";
}

export interface AdminUserFilters {
  page: number;
  limit: number;
  search?: string;
  role?: ApplicationRole | "all";
}
