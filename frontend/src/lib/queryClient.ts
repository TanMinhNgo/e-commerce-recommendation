import { MutationCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/apiError";

const shouldRetry = (failureCount: number, error: Error): boolean => {
  if (error.name === "AbortError") {
    return false;
  }

  if (
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    ![408, 429].includes(error.status)
  ) {
    return false;
  }

  return failureCount < 2;
};

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error) => {
      const description =
        error instanceof ApiError && error.requestId
          ? `Request ID: ${error.requestId}`
          : undefined;
      toast.error(error.message, { description });
    },
  }),
  defaultOptions: {
    queries: {
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: shouldRetry,
      staleTime: 30 * 1000,
    },
    mutations: {
      retry: false,
    },
  },
});
