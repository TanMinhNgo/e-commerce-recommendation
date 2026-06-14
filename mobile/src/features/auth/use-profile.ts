import { useAuth } from '@clerk/expo';
import { useQuery } from '@tanstack/react-query';

import type { Profile } from '@/features/auth/types';
import { apiRequest } from '@/lib/api-client';

export const useProfile = (enabled = true) => {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: ['profile'],
    enabled,
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return apiRequest<Profile>('/api/v1/auth/me', token);
    },
  });
};
