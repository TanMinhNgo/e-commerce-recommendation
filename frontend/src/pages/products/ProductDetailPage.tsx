import { useQuery } from "@tanstack/react-query";
import { CheckIcon, ImageIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ErrorState } from "@/components/feedback/ErrorState";
import { StorefrontShell } from "@/components/layout/StorefrontShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddToCart } from "@/features/cart/hooks/useCartMutations";
import { useEventTracker } from "@/features/events/hooks/useEventTracker";
import { ProductGrid } from "@/features/products/components/ProductGrid";
import { productQueryOptions } from "@/features/products/queries/productQueries";
import type { ProductVariant } from "@/features/products/types";
import { similarQueryOptions } from "@/features/recommendations/queries/recommendationQueries";
import { ReviewSection } from "@/features/reviews/components/ReviewSection";
import { buildIKUrl } from "@/utils/buildIKUrl";
import { cn } from "@/utils/cn";
import { formatPrice } from "@/utils/formatPrice";

const variantPrice = (variant: ProductVariant): number =>
  variant.effectivePrice ?? variant.price;

export function ProductDetailPage() {
  const { slug = "" } = useParams();
  const productQuery = useQuery(productQueryOptions(slug));
  const product = productQuery.data;
  const similar = useQuery({
    ...similarQueryOptions(product?._id ?? "", 4),
    enabled: Boolean(product?._id),
  });
  const addToCart = useAddToCart();
  const { trackViewOnce } = useEventTracker();
  const [selectedImage, setSelectedImage] = useState(0);
  const [variantId, setVariantId] = useState<string>();
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      trackViewOnce(product._id, "product-detail");
    }
  }, [product, trackViewOnce]);

  if (productQuery.isPending) {
    return (
      <StorefrontShell>
        <main className="bg-white px-6 py-16 text-black">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2">
            <Skeleton className="aspect-square rounded-xl" />
            <div className="space-y-5">
              <Skeleton className="h-12 w-4/5" />
              <Skeleton className="h-7 w-1/3" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        </main>
      </StorefrontShell>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <StorefrontShell>
        <main className="bg-white text-black">
          <ErrorState
            description="Sản phẩm không tồn tại hoặc chưa thể tải."
            onRetry={() => void productQuery.refetch()}
            retryLabel="Thử lại"
            title="Không thể mở sản phẩm"
          />
        </main>
      </StorefrontShell>
    );
  }

  const selectedVariant = product.variants.find((variant) => variant._id === variantId);
  const hasVariants = product.variants.length > 0;
  const activeVariants = product.variants.filter((variant) => variant.isActive);
  const price = selectedVariant
    ? variantPrice(selectedVariant)
    : product.effectivePrice ?? product.price;
  const originalPrice = selectedVariant
    ? selectedVariant.originalPrice ?? selectedVariant.price
    : product.originalPrice ?? product.price;
  const stock = selectedVariant?.stock ?? (hasVariants ? 0 : product.stock);
  const zoomImage = buildIKUrl(product.images[selectedImage]?.url, {
    width: 1200,
    quality: 90,
  });

  return (
    <StorefrontShell>
      <main className="bg-white text-black">
        <section className="px-6 py-8 md:py-14">
          <div className="mx-auto max-w-7xl">
            <nav aria-label="Đường dẫn" className="mb-8 text-sm text-zinc-500">
              <Link className="hover:text-black" to="/">Trang chủ</Link>
              <span className="px-2">/</span>
              <Link className="hover:text-black" to="/products">Sản phẩm</Link>
              <span className="px-2">/</span>
              <span className="text-black">{product.name}</span>
            </nav>
            <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <div className="aspect-square overflow-hidden rounded-xl bg-zinc-100">
                  {zoomImage ? (
                    <img
                      alt={product.images[selectedImage]?.name || product.name}
                      className="size-full object-cover"
                      decoding="async"
                      fetchPriority="high"
                      height={1200}
                      sizes="(min-width: 1024px) 58vw, 100vw"
                      src={zoomImage}
                      width={1200}
                    />
                  ) : (
                    <div className="grid size-full place-items-center text-zinc-400">
                      <ImageIcon className="size-14" strokeWidth={1.5} />
                    </div>
                  )}
                </div>
                {product.images.length > 1 ? (
                  <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">
                    {product.images.map((image, index) => (
                      <button
                        aria-label={`Xem ảnh ${String(index + 1)}`}
                        className={cn(
                          "aspect-square overflow-hidden rounded-lg border-2",
                          selectedImage === index ? "border-black" : "border-transparent",
                        )}
                        key={image.fileId}
                        onClick={() => setSelectedImage(index)}
                        type="button"
                      >
                        <img
                          alt=""
                          className="size-full object-cover"
                          decoding="async"
                          height={400}
                          loading="lazy"
                          sizes="(min-width: 640px) 96px, 25vw"
                          src={buildIKUrl(image.thumbnailUrl ?? image.url, {
                            width: 400,
                            quality: 80,
                            format: "auto",
                          })}
                          width={400}
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="lg:sticky lg:top-8 lg:self-start">
                <p className="text-sm text-zinc-500">
                  {product.categories.map((category) => category.name).join(" · ")}
                </p>
                <h1 className="font-display mt-3 text-[clamp(2.5rem,5vw,4.375rem)] leading-[1.02]">
                  {product.name}
                </h1>
                <div className="mt-6 flex items-baseline gap-3">
                  <span className="text-2xl font-medium">{formatPrice(price)}</span>
                  {originalPrice > price ? (
                    <span className="text-zinc-400 line-through">
                      {formatPrice(originalPrice)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-7 whitespace-pre-line leading-7 text-zinc-600">
                  {product.description}
                </p>
                {hasVariants ? (
                  <div className="mt-8">
                    <div className="flex items-center justify-between">
                      <h2 className="font-medium">Chọn phiên bản</h2>
                      <span className="text-sm text-zinc-500">
                        {activeVariants.length} lựa chọn
                      </span>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {activeVariants.map((variant) => (
                        <button
                          className={cn(
                            "min-h-20 rounded-lg border p-4 text-left",
                            variantId === variant._id
                              ? "border-black bg-zinc-50"
                              : "border-zinc-200 hover:border-zinc-500",
                            variant.stock <= 0 && "opacity-45",
                          )}
                          disabled={variant.stock <= 0}
                          key={variant._id}
                          onClick={() => {
                            setVariantId(variant._id);
                            setQuantity(1);
                          }}
                          type="button"
                        >
                          <span className="flex items-center justify-between gap-3 font-medium">
                            {variant.name}
                            {variantId === variant._id ? <CheckIcon className="size-4" /> : null}
                          </span>
                          <span className="mt-1 block text-sm text-zinc-500">
                            {Object.entries(variant.attributes)
                              .map(([key, value]) => `${key}: ${value}`)
                              .join(" · ") || variant.sku}
                          </span>
                          <span className="mt-2 block text-sm">
                            {formatPrice(variantPrice(variant))} · {variant.stock} còn lại
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="mt-8 flex flex-wrap gap-3">
                  <div className="flex h-12 items-center rounded-full border">
                    <Button
                      aria-label="Giảm số lượng"
                      disabled={quantity <= 1}
                      onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                      size="icon"
                      variant="ghost"
                    >
                      <MinusIcon />
                    </Button>
                    <span className="w-10 text-center">{quantity}</span>
                    <Button
                      aria-label="Tăng số lượng"
                      disabled={stock <= quantity}
                      onClick={() => setQuantity((value) => Math.min(stock, value + 1))}
                      size="icon"
                      variant="ghost"
                    >
                      <PlusIcon />
                    </Button>
                  </div>
                  <Button
                    className="min-w-56 flex-1"
                    disabled={
                      addToCart.isPending ||
                      stock <= 0 ||
                      (hasVariants && !selectedVariant)
                    }
                    onClick={() =>
                      addToCart.mutate({
                        productId: product._id,
                        ...(selectedVariant ? { variantId: selectedVariant._id } : {}),
                        quantity,
                      })
                    }
                    size="lg"
                  >
                    {hasVariants && !selectedVariant
                      ? "Chọn phiên bản"
                      : stock <= 0
                        ? "Hết hàng"
                        : "Thêm vào giỏ"}
                  </Button>
                </div>
                {selectedVariant ? (
                  <p className="mt-4 text-sm text-zinc-500">
                    SKU {selectedVariant.sku} · {selectedVariant.stock} sản phẩm có sẵn
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>
        <ReviewSection productId={product._id} />
        <section className="border-t px-6 py-20 md:py-28">
          <div className="mx-auto max-w-7xl">
            <h2 className="font-display text-display-lg mb-12">Có thể bạn cũng thích</h2>
            {similar.isPending ? <Skeleton className="h-80 w-full rounded-xl" /> : null}
            {similar.data && similar.data.length > 0 ? (
              <ProductGrid impression="similar" personalized products={similar.data} />
            ) : null}
          </div>
        </section>
      </main>
    </StorefrontShell>
  );
}
