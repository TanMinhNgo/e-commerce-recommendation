import { apiRequest } from '@/lib/api-client';

import type { CheckoutQuote, CheckoutResult, ShippingAddress } from './types';

export const getCheckoutQuote = (token: string, voucherCode: string): Promise<CheckoutQuote> =>
  apiRequest<CheckoutQuote>('/api/v1/checkout/quote', token, {
    method: 'POST',
    body: JSON.stringify(voucherCode ? { voucherCode } : {}),
  });

export const createCheckout = (
  token: string,
  input: {
    email: string;
    shippingAddress: ShippingAddress;
    voucherCode: string;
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
      ...(input.voucherCode ? { voucherCode: input.voucherCode } : {}),
    }),
  });
