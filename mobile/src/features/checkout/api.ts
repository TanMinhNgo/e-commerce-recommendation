import { apiRequest } from '@/lib/api-client';

import type { CheckoutResult, ShippingAddress } from './types';

export const createCheckout = (
  token: string,
  input: {
    email: string;
    shippingAddress: ShippingAddress;
    idempotencyKey: string;
  },
): Promise<CheckoutResult> =>
  apiRequest<CheckoutResult>('/api/v1/checkout', token, {
    method: 'POST',
    headers: { 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({
      email: input.email,
      shippingAddress: {
        ...input.shippingAddress,
        country: input.shippingAddress.country.toUpperCase(),
      },
    }),
  });
