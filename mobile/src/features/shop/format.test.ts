import { describe, expect, it } from 'vitest';

import { formatPrice, getProductImage, getProductPrice } from './format';

describe('shop format helpers', () => {
  it('formats Vietnamese prices without decimals', () => {
    expect(formatPrice(125000)).toContain('125.000');
  });

  it('prefers effective price and thumbnail image', () => {
    expect(getProductPrice({ price: 200000, effectivePrice: 150000 })).toBe(150000);
    expect(
      getProductImage({
        images: [{ thumbnailUrl: 'https://cdn.test/thumb.jpg', url: 'https://cdn.test/full.jpg' }],
      }),
    ).toBe('https://cdn.test/thumb.jpg');
  });
});
