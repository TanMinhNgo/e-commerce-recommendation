export type DeliveryStatus = 'ready_for_pickup' | 'shipping' | 'delivery_failed';
export type DeliveryActionStatus = DeliveryStatus | 'delivered';

export interface OrderItem {
  productId: string;
  name: string;
  variantName?: string | null;
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface ShipperOrder {
  _id: string;
  orderNumber: string;
  email: string;
  status: DeliveryStatus;
  items: OrderItem[];
  total: number;
  currency: string;
  shippingAddress: ShippingAddress;
  fulfillment?: {
    assignedAt?: string;
    pickedUpAt?: string;
    deliveryFailedAt?: string;
    deliveryFailureReason?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export type UpdatedShipperOrder = Omit<ShipperOrder, 'status'> & {
  status: DeliveryActionStatus;
};

export interface OrderStatusEvent {
  orderId: string;
  orderNumber: string;
  status: string;
  reason: string;
  occurredAt: string;
}
