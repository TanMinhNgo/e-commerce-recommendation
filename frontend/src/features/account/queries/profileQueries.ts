import { queryOptions } from "@tanstack/react-query";
import type { CurrentProfile } from "@/features/account/types";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";

export const profileQueryOptions = queryOptions({
  queryKey: queryKeys.profile,
  queryFn: async () =>
    (await apiClient.request<CurrentProfile>("auth/me")).data,
  staleTime: 60_000,
});
