import type { Product, ProductVariant } from "@/features/products/types";

const resolveSale = (
  price: number,
  sale: { price: number; startsAt: string; endsAt: string } | null,
) => {
  const now = Date.now();
  const active = Boolean(
    sale &&
      new Date(sale.startsAt).getTime() <= now &&
      new Date(sale.endsAt).getTime() > now,
  );
  const effectivePrice = active && sale ? sale.price : price;
  return {
    originalPrice: price,
    effectivePrice,
    isOnSale: active,
    discountPercent: active
      ? Math.round(((price - effectivePrice) / price) * 100)
      : 0,
  };
};

const normalizeVariant = (variant: ProductVariant): ProductVariant => ({
  ...variant,
  ...(
    variant.effectivePrice === undefined
      ? resolveSale(variant.price, variant.sale)
      : {}
  ),
});

export const normalizeProductPricing = (product: Product): Product => {
  const variants = product.variants.map(normalizeVariant);
  if (product.effectivePrice !== undefined) {
    return { ...product, variants };
  }

  if (variants.length > 0) {
    const active = variants.filter((variant) => variant.isActive);
    const sellable = active.length > 0 ? active : variants;
    return {
      ...product,
      variants,
      originalPrice: product.price,
      effectivePrice: Math.min(
        ...sellable.map((variant) => variant.effectivePrice ?? variant.price),
      ),
      isOnSale: sellable.some((variant) => variant.isOnSale),
      discountPercent: Math.max(
        ...sellable.map((variant) => variant.discountPercent ?? 0),
      ),
    };
  }

  return { ...product, variants, ...resolveSale(product.price, product.sale) };
};
