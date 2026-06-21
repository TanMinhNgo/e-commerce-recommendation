export const formatPrice = (
  value: number,
  currency = 'VND',
  locale = 'vi-VN',
): string =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);

export const getProductPrice = (product: {
  effectivePrice?: number;
  price: number;
}): number => product.effectivePrice ?? product.price;

export const getProductImage = (product: {
  images: { thumbnailUrl: string | null; url: string }[];
}): string | undefined => product.images[0]?.thumbnailUrl ?? product.images[0]?.url;
