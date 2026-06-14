import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";
import type {
  CheckoutQuote,
  CheckoutResult,
  ShippingAddress,
} from "@/features/checkout/types";

export const checkoutQuoteQueryOptions = (voucherCode: string) =>
  queryOptions({
    queryKey: [...queryKeys.checkout, "quote", voucherCode],
    queryFn: async () =>
      (
        await apiClient.request<CheckoutQuote>("checkout/quote", {
          method: "POST",
          json: voucherCode ? { voucherCode } : {},
        })
      ).data,
    staleTime: 0,
  });

interface CreateCheckoutInput {
  email: string;
  shippingAddress: ShippingAddress;
  voucherCode: string;
  idempotencyKey: string;
}

export const createCheckout = async ({
  email,
  shippingAddress,
  voucherCode,
  idempotencyKey,
}: CreateCheckoutInput): Promise<CheckoutResult> =>
  (
    await apiClient.request<CheckoutResult>("checkout", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      json: {
        email,
        shippingAddress: {
          ...shippingAddress,
          country: shippingAddress.country.toUpperCase(),
          ...(shippingAddress.line2 ? {} : { line2: undefined }),
        },
        ...(voucherCode ? { voucherCode } : {}),
      },
    })
  ).data;
