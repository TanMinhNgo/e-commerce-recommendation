import { apiRequest } from '@/lib/api-client';

import type { Cart } from './types';

export const getCart = (token: string): Promise<Cart> => apiRequest<Cart>('/api/v1/cart', token);

export const addCartItem = (
  token: string,
  input: { productId: string; variantId?: string; quantity: number },
): Promise<Cart> =>
  apiRequest<Cart>('/api/v1/cart/items', token, {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateCartItem = (
  token: string,
  input: { productId: string; variantId?: string; quantity: number },
): Promise<Cart> =>
  apiRequest<Cart>(`/api/v1/cart/items/${encodeURIComponent(input.productId)}`, token, {
    method: 'PATCH',
    body: JSON.stringify({
      ...(input.variantId ? { variantId: input.variantId } : {}),
      quantity: input.quantity,
    }),
  });
