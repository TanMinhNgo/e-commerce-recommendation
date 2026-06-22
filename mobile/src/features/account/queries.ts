import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { listAddresses, listWishlist, updatePreferences } from '@/features/account/api';

export const accountKey = ['customer', 'account'] as const;

export const useAddresses = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...accountKey, 'addresses'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return listAddresses(token);
    },
  });
};

export const useWishlist = () => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: [...accountKey, 'wishlist'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return listWishlist(token);
    },
  });
};

export const useUpdatePreferences = () => {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { categories: string[]; tags: string[] }) => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return updatePreferences(token, input);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['profile'] }),
  });
};
