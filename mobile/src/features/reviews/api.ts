import { apiRequest } from '@/lib/api-client';

import type { Review, ReviewInput } from './types';

export const listReviews = (token: string, productId: string): Promise<Review[]> =>
  apiRequest<Review[]>(`/api/v1/products/${encodeURIComponent(productId)}/reviews?page=1&limit=6`, token);

export const getOwnReview = (token: string, productId: string): Promise<Review | null> =>
  apiRequest<Review | null>(
    `/api/v1/products/${encodeURIComponent(productId)}/reviews/me`,
    token,
    undefined,
    { allowNull: true },
  );

export const createReview = (
  token: string,
  productId: string,
  input: ReviewInput,
): Promise<Review> =>
  apiRequest<Review>(`/api/v1/products/${encodeURIComponent(productId)}/reviews`, token, {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateReview = (
  token: string,
  productId: string,
  input: ReviewInput,
): Promise<Review> =>
  apiRequest<Review>(`/api/v1/products/${encodeURIComponent(productId)}/reviews/me`, token, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
