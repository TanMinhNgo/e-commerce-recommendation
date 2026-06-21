export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'payment_review'
  | 'refund_pending'
  | 'processing'
  | 'ready_for_pickup'
  | 'shipping'
  | 'delivered'
  | 'delivery_failed'
  | 'refund_requested'
  | 'refunded'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  variantId?: string | null;
  variantName?: string | null;
  name: string;
  slug: string;
  image: string | null;
  unitPrice: number;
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
  paymentStatus?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  currency: string;
  shippingAddress: OrderAddress;
  createdAt: string;
  updatedAt: string;
}
