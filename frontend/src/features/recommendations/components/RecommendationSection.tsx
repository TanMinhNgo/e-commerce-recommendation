import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ProductGrid } from "@/features/products/components/ProductGrid";
import { ProductGridSkeleton } from "@/features/products/components/ProductGridSkeleton";
import {
  feedQueryOptions,
  trendingQueryOptions,
} from "@/features/recommendations/queries/recommendationQueries";

interface RecommendationSectionProps {
  description: string;
  kind: "feed" | "trending";
  title: string;
}

export const RecommendationSection = ({
  description,
  kind,
  title,
}: RecommendationSectionProps) => {
  const query = useQuery(
    kind === "feed" ? feedQueryOptions(8) : trendingQueryOptions(8),
  );

  return (
    <section className="bg-white px-6 py-20 text-black md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 max-w-2xl">
          <h2 className="font-display text-display-lg">{title}</h2>
          <p className="mt-5 text-base leading-7 text-zinc-600">{description}</p>
        </div>
        {query.isPending ? <ProductGridSkeleton count={8} /> : null}
        {query.isError ? (
          <ErrorState
            description="Nội dung gợi ý chưa thể tải. Danh mục sản phẩm vẫn sẵn sàng."
            onRetry={() => void query.refetch()}
            retryLabel="Thử lại"
            title="Không thể tải gợi ý"
          />
        ) : null}
        {query.data ? (
          <ProductGrid
            impression={kind}
            personalized={kind === "feed"}
            products={query.data}
          />
        ) : null}
      </div>
    </section>
  );
};
