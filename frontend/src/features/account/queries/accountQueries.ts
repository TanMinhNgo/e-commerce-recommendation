import { queryOptions } from "@tanstack/react-query";
import type {
  AccountAddress,
  AccountAddressInput,
  AccountPreferences,
} from "@/features/account/types";
import type { Product } from "@/features/products/types";
import { normalizeProductPricing } from "@/features/products/utils/productPricing";
import { apiClient } from "@/lib/apiClient";
import { queryKeys } from "@/lib/queryKeys";

export const addressesQueryOptions = queryOptions({
  queryKey: [...queryKeys.profile, "addresses"],
  queryFn: async () =>
    (await apiClient.request<AccountAddress[]>("account/addresses")).data,
});

export const wishlistQueryOptions = queryOptions({
  queryKey: [...queryKeys.profile, "wishlist"],
  queryFn: async () =>
    (await apiClient.request<Product[]>("account/wishlist")).data.map(
      normalizeProductPricing,
    ),
});

export const createAddress = async (
  input: AccountAddressInput,
): Promise<AccountAddress> =>
  (
    await apiClient.request<AccountAddress>("account/addresses", {
      method: "POST",
      json: input,
    })
  ).data;

export const updateAddress = async ({
  addressId,
  input,
}: {
  addressId: string;
  input: AccountAddressInput;
}): Promise<AccountAddress> =>
  (
    await apiClient.request<AccountAddress>(
      `account/addresses/${addressId}`,
      { method: "PATCH", json: input },
    )
  ).data;

export const removeAddress = async (addressId: string): Promise<void> => {
  await apiClient.request(`account/addresses/${addressId}`, {
    method: "DELETE",
  });
};

export const updatePreferences = async (
  input: AccountPreferences,
): Promise<AccountPreferences> =>
  (
    await apiClient.request<AccountPreferences>("account/preferences", {
      method: "PATCH",
      json: input,
    })
  ).data;

export const addWishlistItem = async (productId: string): Promise<Product> =>
  (
    await apiClient.request<Product>("account/wishlist", {
      method: "POST",
      json: { productId },
    })
  ).data;

export const removeWishlistItem = async (productId: string): Promise<void> => {
  await apiClient.request(`account/wishlist/${productId}`, {
    method: "DELETE",
  });
};
