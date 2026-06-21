import { useAuth } from "@clerk/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HeartIcon, ImageIcon, ShoppingBagIcon } from "lucide-react";
import { type MouseEvent, useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addWishlistItem } from "@/features/account/queries/accountQueries";
import type { Product } from "@/features/products/types";
import { useAddToCart } from "@/features/cart/hooks/useCartMutations";
import { useEventTracker } from "@/features/events/hooks/useEventTracker";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";
import { buildIKUrl } from "@/utils/buildIKUrl";
import { cn } from "@/utils/cn";
import { formatPrice } from "@/utils/formatPrice";
import { queryKeys } from "@/lib/queryKeys";

interface ProductCardProps {
  impression?: string;
  personalized?: boolean;
  product: Product;
}

export const ProductCard = ({
  impression = "catalog",
  personalized = false,
  product,
}: ProductCardProps) => {
  const [cardRef, isIntersecting] = useIntersectionObserver<HTMLElement>({
    freezeOnceVisible: true,
    threshold: 0.55,
  });
  const { track, trackViewOnce } = useEventTracker();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const addToCart = useAddToCart();
  const saveProduct = useMutation({
    mutationFn: addWishlistItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [...queryKeys.profile, "wishlist"],
      });
      toast.success("Đã lưu sản phẩm.");
    },
    onError: (error) => toast.error(error.message),
  });
  const image = buildIKUrl(product.images[0]?.url, {
    width: 400,
    quality: 80,
    format: "auto",
  });
  const price = product.effectivePrice ?? product.price;
  const originalPrice = product.originalPrice ?? product.price;
  const availableVariants = product.variants.filter(
    (variant) => variant.isActive && variant.stock > 0,
  );
  const hasVariants = product.variants.length > 0;
  const outOfStock = hasVariants ? availableVariants.length === 0 : product.stock <= 0;

  useEffect(() => {
    if (isIntersecting) {
      trackViewOnce(product._id, impression);
    }
  }, [impression, isIntersecting, product._id, trackViewOnce]);

  const handleAdd = (event: MouseEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    if (hasVariants) {
      return;
    }
    addToCart.mutate({ productId: product._id, quantity: 1 });
  };

  const handleLike = (event: MouseEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    track("like", product._id, { impression });
    if (isSignedIn) {
      saveProduct.mutate(product._id);
    } else {
      toast.info("Đăng nhập để lưu sản phẩm.");
    }
  };

  return (
    <article className="group min-w-0" ref={cardRef}>
      <div className="relative overflow-hidden rounded-xl bg-zinc-100">
        <Link
          aria-label={product.name}
          className="block aspect-[4/5]"
          onClick={() => track("click", product._id, { impression })}
          to={`/products/${product.slug}`}
        >
          {image ? (
            <img
              alt={product.images[0]?.name || product.name}
              className="size-full object-cover transition duration-500 group-hover:scale-[1.025]"
              decoding="async"
              height={500}
              loading="lazy"
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 100vw"
              src={image}
              width={400}
            />
          ) : (
            <span className="grid size-full place-items-center bg-zinc-100 text-zinc-400">
              <ImageIcon aria-hidden="true" className="size-10" strokeWidth={1.5} />
            </span>
          )}
        </Link>
        <Button
          aria-label={`Yêu thích ${product.name}`}
          className="absolute top-3 right-3 bg-white/90 text-black hover:bg-white"
          onClick={handleLike}
          disabled={saveProduct.isPending}
          size="icon"
          type="button"
          variant="ghost"
        >
          <HeartIcon />
        </Button>
        {product.isOnSale ? (
          <span className="absolute top-3 left-3 rounded-full bg-black px-3 py-1 text-xs font-medium text-white">
            -{product.discountPercent ?? 0}%
          </span>
        ) : null}
      </div>
      <div className="pt-4">
        {personalized ? (
          <p className="mb-2 text-xs text-zinc-500">Dành riêng cho bạn</p>
        ) : null}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              className="font-heading text-lg font-medium text-black hover:underline"
              onClick={() => track("click", product._id, { impression })}
              to={`/products/${product.slug}`}
            >
              {product.name}
            </Link>
            <p className="mt-1 line-clamp-1 text-sm text-zinc-500">
              {product.categories.map((category) => category.name).join(", ") ||
                "Shoppy collection"}
            </p>
          </div>
          <Button
            aria-label={
              hasVariants ? `Chọn phiên bản ${product.name}` : `Thêm ${product.name} vào giỏ`
            }
            asChild={hasVariants}
            className={cn(
              "shrink-0",
              outOfStock && "pointer-events-none opacity-45",
            )}
            disabled={outOfStock || addToCart.isPending}
            onClick={hasVariants ? undefined : handleAdd}
            size="icon"
            type={hasVariants ? undefined : "button"}
            variant="outline"
          >
            {hasVariants ? (
              <Link to={`/products/${product.slug}`}>
                <ShoppingBagIcon />
              </Link>
            ) : (
              <ShoppingBagIcon />
            )}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-medium text-black">
            {hasVariants ? "Từ " : ""}
            {formatPrice(price)}
          </span>
          {product.isOnSale && originalPrice > price ? (
            <span className="text-sm text-zinc-400 line-through">
              {formatPrice(originalPrice)}
            </span>
          ) : null}
          <span
            className={cn(
              "ml-auto text-xs",
              outOfStock ? "text-red-600" : "text-zinc-500",
            )}
          >
            {outOfStock
              ? "Hết hàng"
              : hasVariants
                ? `${String(availableVariants.length)} lựa chọn`
                : `${String(product.stock)} còn lại`}
          </span>
        </div>
      </div>
    </article>
  );
};
