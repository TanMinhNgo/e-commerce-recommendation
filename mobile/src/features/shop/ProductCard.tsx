import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { formatPrice, getProductImage, getProductPrice } from '@/features/shop/format';
import type { Product } from '@/features/shop/types';
import { useI18n } from '@/lib/i18n';

export function ProductCard({ product }: { product: Product }) {
  const { t } = useI18n();
  const image = getProductImage(product);
  const price = getProductPrice(product);
  const originalPrice = product.originalPrice ?? product.price;
  const outOfStock =
    product.variants.length > 0
      ? product.variants.every((variant) => !variant.isActive || variant.stock <= 0)
      : product.stock <= 0;

  return (
    <Link href={`/(customer)/products/${product.slug}`} asChild>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => ({
          width: '48%',
          gap: 10,
          opacity: pressed ? 0.76 : 1,
        })}>
        <View
          style={{
            aspectRatio: 0.82,
            overflow: 'hidden',
            borderRadius: 22,
            borderCurve: 'continuous',
            backgroundColor: '#e7e8df',
          }}>
          {image ? (
            <Image
              source={image}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={180}
            />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text selectable style={{ color: '#777d70', fontWeight: '800' }}>
                Shoppy
              </Text>
            </View>
          )}
          {product.isOnSale ? (
            <View
              style={{
                position: 'absolute',
                top: 10,
                left: 10,
                borderRadius: 999,
                backgroundColor: '#181b16',
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}>
              <Text selectable style={{ color: '#ffffff', fontSize: 12, fontWeight: '800' }}>
                -{product.discountPercent ?? 0}%
              </Text>
            </View>
          ) : null}
        </View>
        <View style={{ gap: 4 }}>
          <Text selectable numberOfLines={2} style={{ color: '#181b16', fontWeight: '800' }}>
            {product.name}
          </Text>
          <Text selectable style={{ color: outOfStock ? '#a4332a' : '#62685d', fontSize: 12 }}>
            {outOfStock ? t('productOutOfStock') : product.categories[0]?.name ?? 'Shoppy'}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'baseline' }}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {formatPrice(price)}
            </Text>
            {product.isOnSale && originalPrice > price ? (
              <Text
                selectable
                style={{
                  color: '#8a9083',
                  fontSize: 12,
                  textDecorationLine: 'line-through',
                }}>
                {formatPrice(originalPrice)}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}
