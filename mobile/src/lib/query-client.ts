import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api-client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) =>
        error instanceof ApiError && [401, 403, 404].includes(error.status)
          ? false
          : failureCount < 2,
    },
    mutations: {
      retry: false,
    },
  },
});
