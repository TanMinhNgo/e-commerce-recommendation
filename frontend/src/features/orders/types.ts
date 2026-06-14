import type { OrderStatus, PaymentStatus } from "@/types/orderRealtime";

export interface OrderItem {
  productId: string;
  variantId?: string | null;
  variantName?: string | null;
  variantSku?: string | null;
  variantAttributes?: Record<string, string>;
  name: string;
  slug: string;
  image: string | null;
  unitPrice: number;
  originalUnitPrice: number;
  saleDiscount: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderAddress {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  email: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  items: OrderItem[];
  subtotal: number;
  originalSubtotal: number;
  productDiscount: number;
  discount: number;
  shipping: number;
  total: number;
  currency: string;
  couponCode?: string;
  reservationExpiresAt?: string;
  assignedShipperId?: string;
  fulfillment?: {
    confirmedAt?: string;
    readyForPickupAt?: string;
    assignedAt?: string;
    pickedUpAt?: string;
    deliveredAt?: string;
    deliveryFailedAt?: string;
    deliveryFailureReason?: string;
  };
  refundRequest?: {
    reason?: string;
    requestedAt?: string;
    decision?: "approved" | "rejected";
    decisionNote?: string;
    decidedAt?: string;
  };
  paymentReview?: {
    enteredAt?: string;
    decision?: "fulfill" | "refund";
    note?: string;
    decidedAt?: string;
    resolvedAt?: string;
  };
  shippingAddress: OrderAddress;
  createdAt: string;
  updatedAt: string;
}
