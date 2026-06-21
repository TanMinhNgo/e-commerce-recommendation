import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { ProductCard } from '@/features/shop/ProductCard';
import { useRecommendationFeed } from '@/features/shop/queries';

export default function CustomerHomeScreen() {
  const feed = useRecommendationFeed();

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
          Gợi ý mua sắm theo nhịp của bạn.
        </Text>
        <Text selectable style={{ color: '#d7dece', lineHeight: 22 }}>
          Khám phá sản phẩm nổi bật, tìm kiếm nhanh và mở chi tiết sản phẩm ngay trên điện thoại.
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
              Xem sản phẩm
            </Text>
          </Pressable>
        </Link>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text selectable style={{ color: '#181b16', fontSize: 24, fontWeight: '900' }}>
            Dành cho bạn
          </Text>
          <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
            Tự động dùng sản phẩm đang thịnh hành khi feed cá nhân chưa sẵn sàng.
          </Text>
        </View>
      </View>

      {feed.isPending ? <ActivityIndicator color="#50734a" size="large" /> : null}
      {feed.isError ? (
        <View style={messageCardStyle}>
          <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
            Không tải được gợi ý.
          </Text>
          <Pressable onPress={() => void feed.refetch()} style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              Thử lại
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
              Catalog
            </Text>
          </Pressable>
        </Link>
        <Link href="/(customer)/account" asChild>
          <Pressable style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              Tài khoản
            </Text>
          </Pressable>
        </Link>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Link href="/(customer)/cart" asChild>
          <Pressable style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              Giỏ hàng
            </Text>
          </Pressable>
        </Link>
        <Link href="/(customer)/orders" asChild>
          <Pressable style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              Đơn hàng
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
