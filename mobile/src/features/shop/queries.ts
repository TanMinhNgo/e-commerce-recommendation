import { useAuth } from '@clerk/expo';
import { useQuery } from '@tanstack/react-query';

import {
  getFeed,
  getProduct,
  getTrending,
  listCategories,
  listProducts,
  listVouchers,
  trackBehaviorEvent,
} from '@/features/shop/api';
import type { ClientEventType, ProductFilters } from '@/features/shop/types';

export const productsKey = ['customer', 'products'] as const;
export const recommendationsKey = ['customer', 'recommendations'] as const;
export const categoriesKey = ['customer', 'categories'] as const;
export const vouchersKey = ['customer', 'vouchers'] as const;

export const useProducts = (filters: ProductFilters) => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...productsKey, filters],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return listProducts(token, filters);
    },
  });
};

export const useProduct = (slug: string) => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...productsKey, 'detail', slug],
    enabled: slug.length > 0,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return getProduct(token, slug);
    },
  });
};

export const useRecommendationFeed = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...recommendationsKey, 'feed'],
    staleTime: 60_000,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      try {
        const feed = await getFeed(token, 8);
        if (feed.length > 0) return feed;
      } catch {
        // Recommendations should not block mobile browsing.
      }
      return getTrending(token, 8);
    },
  });
};

export const useCategories = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: categoriesKey,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return listCategories(token);
    },
  });
};

export const useVouchers = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: vouchersKey,
    staleTime: 60_000,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return listVouchers(token);
    },
  });
};

export const useEventTracker = () => {
  const { getToken } = useAuth();
  return {
    track: async (
      type: ClientEventType,
      productId?: string,
      metadata: Record<string, unknown> = {},
    ) => {
      const token = await getToken();
      if (!token) return;
      await trackBehaviorEvent(token, {
        type,
        ...(productId ? { productId } : {}),
        metadata,
      }).catch(() => undefined);
    },
  };
};
