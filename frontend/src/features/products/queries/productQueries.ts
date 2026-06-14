import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import type {
  Category,
  Product,
  ProductFilters,
  ProductListMeta,
  Voucher,
} from "@/features/products/types";
import { normalizeProductPricing } from "@/features/products/utils/productPricing";

const PAGE_SIZE = 12;

const productParams = (
  filters: ProductFilters,
  page: number,
): Record<string, string | number> => ({
  page,
  limit: PAGE_SIZE,
  sort: filters.sort ?? "newest",
  ...(filters.search ? { search: filters.search } : {}),
  ...(filters.category ? { category: filters.category } : {}),
  ...(filters.minPrice !== undefined ? { minPrice: filters.minPrice } : {}),
  ...(filters.maxPrice !== undefined ? { maxPrice: filters.maxPrice } : {}),
});

export const productsInfiniteQueryOptions = (filters: ProductFilters) =>
  infiniteQueryOptions({
    queryKey: [...queryKeys.products, filters],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const response = await apiClient.request<Product[], ProductListMeta>(
        "products",
        { searchParams: productParams(filters, pageParam) },
      );
      return {
        items: response.data.map(normalizeProductPricing),
        meta: response.meta,
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta && lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });

export const productQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: [...queryKeys.products, "detail", slug],
    queryFn: async () => {
      const response = await apiClient.request<Product>(`products/${slug}`);
      return normalizeProductPricing(response.data);
    },
  });

export const categoriesQueryOptions = queryOptions({
  queryKey: queryKeys.categories,
  queryFn: async () => (await apiClient.request<Category[]>("categories")).data,
  staleTime: 5 * 60 * 1000,
});

export const vouchersQueryOptions = queryOptions({
  queryKey: queryKeys.vouchers,
  queryFn: async () => (await apiClient.request<Voucher[]>("vouchers")).data,
  staleTime: 60 * 1000,
});
