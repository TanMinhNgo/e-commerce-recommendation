import type { Product } from '@/features/shop/types';
import { apiRequest } from '@/lib/api-client';

import type { AccountAddress, AccountPreferences } from './types';

export const listAddresses = (token: string): Promise<AccountAddress[]> =>
  apiRequest<AccountAddress[]>('/api/v1/account/addresses', token);

export const listWishlist = (token: string): Promise<Product[]> =>
  apiRequest<Product[]>('/api/v1/account/wishlist', token);

export const updatePreferences = (
  token: string,
  input: AccountPreferences,
): Promise<AccountPreferences> =>
  apiRequest<AccountPreferences>('/api/v1/account/preferences', token, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
