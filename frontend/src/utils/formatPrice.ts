export const formatPrice = (
  cents: number,
  locale = "vi-VN",
  currency = "VND",
): string =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "VND" ? 0 : 2,
  }).format(cents);
