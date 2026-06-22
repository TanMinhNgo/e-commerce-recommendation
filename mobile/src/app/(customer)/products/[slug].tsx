import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { useAddCartItem } from '@/features/cart/queries';
import { useOwnReview, useReviews, useSaveReview } from '@/features/reviews/queries';
import { formatPrice, getProductImage, getProductPrice } from '@/features/shop/format';
import { useEventTracker, useProduct } from '@/features/shop/queries';
import { useI18n } from '@/lib/i18n';

export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const product = useProduct(slug ?? '');
  const addToCart = useAddCartItem();
  const events = useEventTracker();
  const { t } = useI18n();
  const productId = product.data?._id ?? '';
  const reviews = useReviews(productId);
  const ownReview = useOwnReview(productId);
  const saveReview = useSaveReview(productId, Boolean(ownReview.data));
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');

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
          {t('productOpenError')}
        </Text>
        <Pressable onPress={() => void product.refetch()} style={secondaryButtonStyle}>
          <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
            {t('retry')}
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
              {t('productVariants')}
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
                  {variant.stock > 0
                    ? t('productSkuStock', { sku: variant.sku, stock: variant.stock })
                    : t('productSkuOutOfStock', { sku: variant.sku })}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text selectable style={{ color: data.stock > 0 ? '#62685d' : '#a4332a', fontWeight: '800' }}>
            {data.stock > 0 ? t('productStock', { stock: data.stock }) : t('productOutOfStock')}
          </Text>
        )}
        <Pressable
          disabled={stock <= 0 || addToCart.isPending}
          onPress={() =>
            addToCart.mutate(
              {
                productId: data._id,
                ...(firstAvailableVariant ? { variantId: firstAvailableVariant._id } : {}),
                quantity: 1,
              },
              {
                onSuccess: () =>
                  void events.track('addToCart', data._id, {
                    source: 'mobile-product-detail',
                    slug: data.slug,
                  }),
              },
            )
          }
          style={({ pressed }) => ({
            minHeight: 54,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 999,
            backgroundColor: stock <= 0 ? '#c8ccc1' : pressed ? '#30342d' : '#181b16',
          })}>
          <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
            {stock <= 0 ? t('productOutOfStock') : addToCart.isPending ? t('productAdding') : t('productAddToCart')}
          </Text>
        </Pressable>

        <View style={{ gap: 12 }}>
          <Text selectable style={{ color: '#181b16', fontSize: 22, fontWeight: '900' }}>
            {t('productReviews')}
          </Text>
          {reviews.data?.map((review) => (
            <View key={review._id} style={reviewCardStyle}>
              <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
                {'★'.repeat(review.rating)}
                {'☆'.repeat(5 - review.rating)}
                {review.verifiedPurchase ? ` · ${t('productVerified')}` : ''}
              </Text>
              <Text selectable style={{ color: '#3c4139', lineHeight: 21 }}>
                {review.body}
              </Text>
            </View>
          ))}
          {reviews.data?.length === 0 ? (
            <Text selectable style={{ color: '#62685d' }}>
              {t('productNoReviews')}
            </Text>
          ) : null}
        </View>

        <View style={reviewCardStyle}>
          <Text selectable style={{ color: '#181b16', fontSize: 18, fontWeight: '900' }}>
            {ownReview.data ? t('productUpdateReview') : t('productWriteReview')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable
                key={value}
                onPress={() => setRating(value)}
                style={{
                  width: 40,
                  height: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 20,
                  backgroundColor: value <= rating ? '#181b16' : '#f7f3e8',
                }}>
                <Text selectable style={{ color: value <= rating ? '#ffffff' : '#181b16', fontWeight: '900' }}>
                  {value}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            accessibilityLabel={t('productReviewBody')}
            multiline
            onChangeText={setReviewBody}
            placeholder={t('productReviewPlaceholder')}
            style={{
              minHeight: 96,
              borderRadius: 16,
              backgroundColor: '#f7f3e8',
              padding: 14,
              color: '#181b16',
              textAlignVertical: 'top',
            }}
            value={reviewBody}
          />
          {saveReview.isError ? (
            <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
              {t('productReviewError')}
            </Text>
          ) : null}
          <Pressable
            disabled={reviewBody.trim().length === 0 || saveReview.isPending}
            onPress={() => saveReview.mutate({ rating, body: reviewBody.trim() })}
            style={{
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 999,
              backgroundColor: reviewBody.trim().length === 0 ? '#c8ccc1' : '#181b16',
            }}>
            <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
              {saveReview.isPending ? t('productSavingReview') : t('productSaveReview')}
            </Text>
          </Pressable>
        </View>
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

const reviewCardStyle = {
  gap: 10,
  padding: 16,
  borderRadius: 18,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
};
