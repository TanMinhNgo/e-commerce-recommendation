import { apiRequest } from '@/lib/api-client';

import type { Product, ProductFilters, ProductPage } from './types';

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
