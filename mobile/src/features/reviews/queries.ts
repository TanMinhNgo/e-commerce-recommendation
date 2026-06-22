import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createReview, getOwnReview, listReviews, updateReview } from '@/features/reviews/api';
import type { ReviewInput } from '@/features/reviews/types';

export const reviewsKey = ['customer', 'reviews'] as const;

export const useReviews = (productId: string) => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...reviewsKey, productId],
    enabled: productId.length > 0,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return listReviews(token, productId);
    },
  });
};

export const useOwnReview = (productId: string) => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...reviewsKey, productId, 'mine'],
    enabled: productId.length > 0,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return getOwnReview(token, productId);
    },
  });
};

export const useSaveReview = (productId: string, hasReview: boolean) => {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReviewInput) => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return hasReview ? updateReview(token, productId, input) : createReview(token, productId, input);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...reviewsKey, productId] });
      void queryClient.invalidateQueries({ queryKey: [...reviewsKey, productId, 'mine'] });
    },
  });
};
