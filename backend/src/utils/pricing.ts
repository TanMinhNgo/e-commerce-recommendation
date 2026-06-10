export interface SaleWindow {
  price: number;
  startsAt: Date | string;
  endsAt: Date | string;
}

export const isSaleActive = (
  sale: SaleWindow | null | undefined,
  now = new Date(),
): sale is SaleWindow =>
  Boolean(
    sale &&
      new Date(sale.startsAt) <= now &&
      new Date(sale.endsAt) > now,
  );

export const resolvePrice = (
  price: number,
  sale: SaleWindow | null | undefined,
  now = new Date(),
) => {
  const active = isSaleActive(sale, now);
  const effectivePrice = active ? sale.price : price;
  return {
    originalPrice: price,
    effectivePrice,
    isOnSale: active,
    discountPercent:
      active && price > 0
        ? Math.round(((price - effectivePrice) / price) * 100)
        : 0,
  };
};
