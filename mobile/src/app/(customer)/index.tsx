import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { ProductCard } from '@/features/shop/ProductCard';
import { useRecommendationFeed } from '@/features/shop/queries';
import { useI18n } from '@/lib/i18n';

export default function CustomerHomeScreen() {
  const feed = useRecommendationFeed();
  const { t } = useI18n();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={feed.isRefetching} onRefresh={() => void feed.refetch()} />}
      contentContainerStyle={{ padding: 16, gap: 22 }}>
      <View
        style={{
          minHeight: 260,
          justifyContent: 'flex-end',
          gap: 16,
          padding: 22,
          borderRadius: 28,
          borderCurve: 'continuous',
          backgroundColor: '#181b16',
        }}>
        <Text selectable style={{ color: '#cfd7c8', fontSize: 13, fontWeight: '800', letterSpacing: 1.4 }}>
          SHOPPY MOBILE
        </Text>
        <Text selectable style={{ color: '#ffffff', fontSize: 36, lineHeight: 40, fontWeight: '900' }}>
          {t('homeTitle')}
        </Text>
        <Text selectable style={{ color: '#d7dece', lineHeight: 22 }}>
          {t('homeDescription')}
        </Text>
        <Link href="/(customer)/products" asChild>
          <Pressable
            style={({ pressed }) => ({
              minHeight: 52,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 999,
              backgroundColor: pressed ? '#e8eadf' : '#ffffff',
            })}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {t('homeBrowse')}
            </Text>
          </Pressable>
        </Link>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text selectable style={{ color: '#181b16', fontSize: 24, fontWeight: '900' }}>
            {t('homeForYou')}
          </Text>
          <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
            {t('homeFallback')}
          </Text>
        </View>
      </View>

      {feed.isPending ? <ActivityIndicator color="#50734a" size="large" /> : null}
      {feed.isError ? (
        <View style={messageCardStyle}>
          <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
            {t('homeError')}
          </Text>
          <Pressable onPress={() => void feed.refetch()} style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {t('retry')}
            </Text>
          </Pressable>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {feed.data?.map((product) => <ProductCard key={product._id} product={product} />)}
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Link href="/(customer)/products" asChild>
          <Pressable style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {t('catalogTitle')}
            </Text>
          </Pressable>
        </Link>
        <Link href="/(customer)/account" asChild>
          <Pressable style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {t('navAccount')}
            </Text>
          </Pressable>
        </Link>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Link href="/(customer)/cart" asChild>
          <Pressable style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {t('navCart')}
            </Text>
          </Pressable>
        </Link>
        <Link href="/(customer)/orders" asChild>
          <Pressable style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {t('navOrders')}
            </Text>
          </Pressable>
        </Link>
      </View>
    </ScrollView>
  );
}

const messageCardStyle = {
  gap: 14,
  padding: 20,
  borderRadius: 22,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
};

const secondaryButtonStyle = {
  flex: 1,
  minHeight: 52,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: '#c8ccc1',
  backgroundColor: '#fffdf7',
};
