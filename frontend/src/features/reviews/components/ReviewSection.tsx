import { useAuth } from "@clerk/react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { BadgeCheckIcon, MessageSquareTextIcon } from "lucide-react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Button } from "@/components/ui/button";
import { ReviewForm } from "@/features/reviews/components/ReviewForm";
import { ReviewGallery } from "@/features/reviews/components/ReviewGallery";
import { ReviewStars } from "@/features/reviews/components/ReviewStars";
import {
  ownReviewQueryOptions,
  reviewsInfiniteQueryOptions,
} from "@/features/reviews/queries/reviewQueries";

export const ReviewSection = ({ productId }: { productId: string }) => {
  const { isLoaded, isSignedIn } = useAuth();
  const reviews = useInfiniteQuery(reviewsInfiniteQueryOptions(productId));
  const ownReview = useQuery(
    ownReviewQueryOptions(productId, isLoaded && isSignedIn),
  );
  const items = reviews.data?.pages.flatMap((page) => page.items) ?? [];
  const total = reviews.data?.pages[0]?.meta?.total ?? 0;
  const average =
    items.length > 0
      ? items.reduce((sum, review) => sum + review.rating, 0) / items.length
      : 0;

  return (
    <section className="border-t bg-white px-6 py-20 text-black md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <p className="text-sm text-zinc-500">{total} đánh giá</p>
            <h2 className="font-display text-display-lg mt-3">Khách hàng nói gì.</h2>
            {items.length > 0 ? (
              <div className="mt-6 flex items-center gap-3">
                <span className="text-3xl font-medium">{average.toFixed(1)}</span>
                <ReviewStars rating={Math.round(average)} />
              </div>
            ) : null}
            <div className="mt-8">
              <ReviewForm
                ownReview={ownReview.data ?? undefined}
                productId={productId}
              />
            </div>
          </div>
          <div>
            {reviews.isPending ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }, (_, index) => (
                  <div className="h-36 animate-pulse rounded-xl bg-zinc-100" key={index} />
                ))}
              </div>
            ) : null}
            {reviews.isError ? (
              <div className="rounded-xl border p-6">
                <p className="font-medium">Không thể tải đánh giá.</p>
                <Button className="mt-4" onClick={() => void reviews.refetch()} variant="outline">
                  Thử lại
                </Button>
              </div>
            ) : null}
            {!reviews.isPending && !reviews.isError && items.length === 0 ? (
              <EmptyState
                description="Hãy là người đầu tiên chia sẻ trải nghiệm về sản phẩm."
                icon={<MessageSquareTextIcon />}
                title="Chưa có đánh giá"
              />
            ) : null}
            <div className="space-y-5">
              {items.map((review) => (
                <article
                  className="rounded-xl border p-6"
                  key={review._id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <ReviewStars rating={review.rating} />
                      <p className="mt-3 text-sm text-zinc-500">
                        {new Intl.DateTimeFormat("vi-VN", {
                          dateStyle: "medium",
                        }).format(new Date(review.createdAt))}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {review.verifiedPurchase ? (
                        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-emerald-100 px-3 text-xs font-medium text-emerald-900">
                          <BadgeCheckIcon className="size-3.5" />
                          Đã mua hàng
                        </span>
                      ) : null}
                      {review.isMine ? (
                        <span className="inline-flex min-h-8 items-center rounded-full bg-zinc-100 px-3 text-xs font-medium">
                          Đánh giá của bạn
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-4 whitespace-pre-line leading-7 text-zinc-700">
                    {review.body}
                  </p>
                  {review.images.length > 0 ? (
                    <ReviewGallery images={review.images} />
                  ) : null}
                </article>
              ))}
            </div>
            {reviews.hasNextPage ? (
              <div className="mt-8 text-center">
                <Button
                  disabled={reviews.isFetchingNextPage}
                  onClick={() => void reviews.fetchNextPage()}
                  variant="outline"
                >
                  {reviews.isFetchingNextPage ? "Đang tải..." : "Xem thêm đánh giá"}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
};
