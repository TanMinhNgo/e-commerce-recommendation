import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { PackageSearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { CatalogFilters } from "@/features/products/components/CatalogFilters";
import { ProductGrid } from "@/features/products/components/ProductGrid";
import { ProductGridSkeleton } from "@/features/products/components/ProductGridSkeleton";
import {
  categoriesQueryOptions,
  productsInfiniteQueryOptions,
  vouchersQueryOptions,
} from "@/features/products/queries/productQueries";
import type { ProductFilters, ProductSort } from "@/features/products/types";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";
import { formatPrice } from "@/utils/formatPrice";

const RECENT_SEARCHES_KEY = "shoppy_recent_searches";

const readFilters = (params: URLSearchParams): ProductFilters => ({
  ...(params.get("q") ? { search: params.get("q") ?? undefined } : {}),
  ...(params.get("category") ? { category: params.get("category") ?? undefined } : {}),
  ...(params.get("minPrice") ? { minPrice: Number(params.get("minPrice")) } : {}),
  ...(params.get("maxPrice") ? { maxPrice: Number(params.get("maxPrice")) } : {}),
  sort: (params.get("sort") as ProductSort | null) ?? "newest",
});

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? "[]") as string[];
    } catch {
      return [];
    }
  });
  const categories = useQuery(categoriesQueryOptions);
  const vouchers = useQuery(vouchersQueryOptions);
  const products = useInfiniteQuery(productsInfiniteQueryOptions(filters));
  const [loadMoreRef, loadMoreVisible] = useIntersectionObserver<HTMLDivElement>({
    rootMargin: "500px",
  });
  const {
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = products;

  useEffect(() => {
    if (loadMoreVisible && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, loadMoreVisible]);

  const updateFilters = (next: ProductFilters): void => {
    const params = new URLSearchParams();
    if (next.search) params.set("q", next.search);
    if (next.category) params.set("category", next.category);
    if (next.minPrice !== undefined) params.set("minPrice", String(next.minPrice));
    if (next.maxPrice !== undefined) params.set("maxPrice", String(next.maxPrice));
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    setSearchParams(params, { replace: true });

    if (next.search) {
      const updated = [
        next.search,
        ...recentSearches.filter((term) => term !== next.search),
      ].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    }
  };

  const items = products.data?.pages.flatMap((page) => page.items) ?? [];
  const total = products.data?.pages[0]?.meta?.total ?? 0;

  return (
    <StorefrontShell>
      <main className="bg-canvas-cream text-black">
        <section className="border-b border-zinc-200 px-6 py-16 md:py-24">
          <div className="mx-auto max-w-7xl">
            <p className="text-sm text-zinc-500">Danh mục Shoppy</p>
            <h1 className="font-display text-display-lg mt-4 max-w-3xl">
              Chọn đúng sản phẩm, theo cách của bạn.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600">
              Tìm kiếm được cá nhân hóa, bộ lọc rõ ràng và giá bán cập nhật trực tiếp.
            </p>
          </div>
        </section>
        <section className="px-6 py-8">
          <div className="mx-auto max-w-7xl">
            {vouchers.data && vouchers.data.length > 0 ? (
              <div className="mb-8 flex gap-3 overflow-x-auto pb-2">
                {vouchers.data.map((voucher) => (
                  <div
                    className="min-w-[260px] rounded-xl bg-pistachio p-5"
                    key={voucher._id}
                  >
                    <p className="font-heading font-medium">{voucher.name}</p>
                    <p className="mt-1 text-sm text-zinc-700">
                      Mã <strong>{voucher.code}</strong>
                      {voucher.minOrderAmount > 0
                        ? ` · Đơn từ ${formatPrice(voucher.minOrderAmount)}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
            <CatalogFilters
              categories={categories.data ?? []}
              filters={filters}
              onChange={updateFilters}
              recentSearches={recentSearches}
            />
          </div>
        </section>
        <section className="bg-white px-6 py-12 md:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex items-end justify-between gap-4 border-b pb-5">
              <div>
                <h2 className="font-heading text-2xl font-medium">
                  {filters.search ? `Kết quả cho “${filters.search}”` : "Tất cả sản phẩm"}
                </h2>
                <p className="mt-1 text-sm text-zinc-500">{total} sản phẩm</p>
              </div>
            </div>
            {products.isPending ? <ProductGridSkeleton count={8} /> : null}
            {products.isError ? (
              <ErrorState
                description="Không thể tải danh mục lúc này."
                onRetry={() => void products.refetch()}
                retryLabel="Thử lại"
                title="Danh mục chưa sẵn sàng"
              />
            ) : null}
            {!products.isPending && !products.isError && items.length === 0 ? (
              <EmptyState
                actionLabel="Xóa bộ lọc"
                description="Thử từ khóa ngắn hơn hoặc mở rộng khoảng giá."
                icon={<PackageSearchIcon />}
                onAction={() => updateFilters({ sort: "newest" })}
                title="Không tìm thấy sản phẩm phù hợp"
              />
            ) : null}
            {items.length > 0 ? (
              <ProductGrid impression="catalog" products={items} />
            ) : null}
            <div className="mt-14 flex justify-center" ref={loadMoreRef}>
              {products.hasNextPage ? (
                <Button
                  disabled={products.isFetchingNextPage}
                  onClick={() => void products.fetchNextPage()}
                  variant="outline"
                >
                  {products.isFetchingNextPage ? "Đang tải..." : "Xem thêm"}
                </Button>
              ) : items.length > 0 ? (
                <p className="text-sm text-zinc-500">Bạn đã xem hết danh mục.</p>
              ) : null}
            </div>
          </div>
        </section>
      </main>
    </StorefrontShell>
  );
}
