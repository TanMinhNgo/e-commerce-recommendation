import { apiRequest } from '@/lib/api-client';

import type { Category, ClientEventType, Product, ProductFilters, ProductPage, Voucher } from './types';

const PAGE_SIZE = 12;

const searchParams = (filters: ProductFilters, page: number): string => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
    sort: filters.sort ?? 'newest',
  });
  if (filters.search?.trim()) {
    params.set('search', filters.search.trim());
  }
  if (filters.category) {
    params.set('category', filters.category);
  }
  return params.toString();
};

export const listProducts = async (
  token: string,
  filters: ProductFilters,
  page = 1,
): Promise<ProductPage> => {
  const response = await apiRequest<Product[]>(
    `/api/v1/products?${searchParams(filters, page)}`,
    token,
  );
  return { items: response, meta: null };
};

export const getProduct = (token: string, slug: string): Promise<Product> =>
  apiRequest<Product>(`/api/v1/products/${encodeURIComponent(slug)}`, token);

export const getFeed = (token: string, limit = 8): Promise<Product[]> =>
  apiRequest<Product[]>(`/api/v1/recommendations/feed?limit=${String(limit)}`, token);

export const getTrending = (token: string, limit = 8): Promise<Product[]> =>
  apiRequest<Product[]>(`/api/v1/recommendations/trending?limit=${String(limit)}`, token);

export const listCategories = (token: string): Promise<Category[]> =>
  apiRequest<Category[]>('/api/v1/categories', token);

export const listVouchers = (token: string): Promise<Voucher[]> =>
  apiRequest<Voucher[]>('/api/v1/vouchers', token);

export const trackBehaviorEvent = (
  token: string,
  input: {
    type: ClientEventType;
    productId?: string;
    metadata?: Record<string, unknown>;
  },
): Promise<{ id: string }> =>
  apiRequest<{ id: string }>('/api/v1/recommendations/events', token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
