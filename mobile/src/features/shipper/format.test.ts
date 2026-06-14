import { describe, expect, it } from 'vitest';

import {
  formatAddress,
  getAllowedDeliveryActions,
} from './format';

describe('shipper delivery rules', () => {
  it('allows pickup or retry only before active delivery', () => {
    expect(getAllowedDeliveryActions('ready_for_pickup')).toEqual(['shipping']);
    expect(getAllowedDeliveryActions('delivery_failed')).toEqual(['shipping']);
    expect(getAllowedDeliveryActions('shipping')).toEqual([
      'delivered',
      'delivery_failed',
    ]);
  });

  it('formats a complete address for copy actions', () => {
    expect(
      formatAddress({
        fullName: 'Nguyen Van A',
        line1: '1 Le Loi',
        city: 'Ho Chi Minh City',
        state: 'Ho Chi Minh',
        postalCode: '700000',
        country: 'VN',
      }),
    ).toBe('1 Le Loi, Ho Chi Minh City, Ho Chi Minh 700000, VN');
  });
});
