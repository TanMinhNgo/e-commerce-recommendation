import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { useAddCartItem } from '@/features/cart/queries';
import { formatPrice, getProductImage, getProductPrice } from '@/features/shop/format';
import { useProduct } from '@/features/shop/queries';

export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const product = useProduct(slug ?? '');
  const addToCart = useAddCartItem();

  if (product.isPending) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#50734a" size="large" />
      </View>
    );
  }

  if (product.isError || !product.data) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '900' }}>
          Không mở được sản phẩm.
        </Text>
        <Pressable onPress={() => void product.refetch()} style={secondaryButtonStyle}>
          <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
            Thử lại
          </Text>
        </Pressable>
      </View>
    );
  }

  const data = product.data;
  const image = getProductImage(data);
  const price = getProductPrice(data);
  const originalPrice = data.originalPrice ?? data.price;
  const activeVariants = data.variants.filter((variant) => variant.isActive);
  const firstAvailableVariant = activeVariants.find((variant) => variant.stock > 0);
  const stock = firstAvailableVariant?.stock ?? (data.variants.length > 0 ? 0 : data.stock);

  return (
    <>
      <Stack.Screen options={{ title: data.name }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 18 }}>
        <View
          style={{
            aspectRatio: 1,
            overflow: 'hidden',
            borderRadius: 28,
            borderCurve: 'continuous',
            backgroundColor: '#e7e8df',
          }}>
          {image ? (
            <Image source={image} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          ) : null}
        </View>

        <View style={{ gap: 10 }}>
          <Text selectable style={{ color: '#62685d', fontWeight: '700' }}>
            {data.categories.map((category) => category.name).join(' · ') || 'Shoppy'}
          </Text>
          <Text selectable style={{ color: '#181b16', fontSize: 34, lineHeight: 38, fontWeight: '900' }}>
            {data.name}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'baseline' }}>
            <Text selectable style={{ color: '#181b16', fontSize: 22, fontWeight: '900' }}>
              {formatPrice(price)}
            </Text>
            {data.isOnSale && originalPrice > price ? (
              <Text selectable style={{ color: '#8a9083', textDecorationLine: 'line-through' }}>
                {formatPrice(originalPrice)}
              </Text>
            ) : null}
          </View>
          <Text selectable style={{ color: '#3c4139', lineHeight: 23 }}>
            {data.description}
          </Text>
        </View>

        {activeVariants.length > 0 ? (
          <View style={{ gap: 10 }}>
            <Text selectable style={{ color: '#181b16', fontSize: 20, fontWeight: '900' }}>
              Phiên bản
            </Text>
            {activeVariants.map((variant) => (
              <View
                key={variant._id}
                style={{
                  gap: 5,
                  padding: 14,
                  borderRadius: 18,
                  backgroundColor: '#fffdf7',
                  borderWidth: 1,
                  borderColor: variant.stock > 0 ? '#d6dacd' : '#edd0cc',
                }}>
                <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
                  {variant.name}
                </Text>
                <Text selectable style={{ color: '#62685d' }}>
                  SKU {variant.sku} · {variant.stock > 0 ? `${variant.stock} còn lại` : 'Hết hàng'}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text selectable style={{ color: data.stock > 0 ? '#62685d' : '#a4332a', fontWeight: '800' }}>
            {data.stock > 0 ? `${data.stock} sản phẩm có sẵn` : 'Hết hàng'}
          </Text>
        )}
        <Pressable
          disabled={stock <= 0 || addToCart.isPending}
          onPress={() =>
            addToCart.mutate({
              productId: data._id,
              ...(firstAvailableVariant ? { variantId: firstAvailableVariant._id } : {}),
              quantity: 1,
            })
          }
          style={({ pressed }) => ({
            minHeight: 54,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 999,
            backgroundColor: stock <= 0 ? '#c8ccc1' : pressed ? '#30342d' : '#181b16',
          })}>
          <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
            {stock <= 0 ? 'Hết hàng' : addToCart.isPending ? 'Đang thêm...' : 'Thêm vào giỏ'}
          </Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const secondaryButtonStyle = {
  minHeight: 48,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  marginTop: 16,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#c8ccc1',
};
