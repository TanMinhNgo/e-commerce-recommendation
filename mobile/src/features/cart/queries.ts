import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addCartItem, getCart, updateCartItem } from '@/features/cart/api';

export const cartKey = ['customer', 'cart'] as const;

export const useCart = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: cartKey,
    staleTime: 15_000,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return getCart(token);
    },
  });
};

export const useAddCartItem = () => {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { productId: string; variantId?: string; quantity: number }) => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return addCartItem(token, input);
    },
    onSuccess: (cart) => queryClient.setQueryData(cartKey, cart),
    onSettled: () => queryClient.invalidateQueries({ queryKey: cartKey }),
  });
};

export const useUpdateCartItem = () => {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { productId: string; variantId?: string; quantity: number }) => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return updateCartItem(token, input);
    },
    onSuccess: (cart) => queryClient.setQueryData(cartKey, cart),
    onSettled: () => queryClient.invalidateQueries({ queryKey: cartKey }),
  });
};
