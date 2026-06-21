import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { orderStatusLabel } from '@/features/orders/format';
import { useOrders } from '@/features/orders/queries';
import { formatPrice } from '@/features/shop/format';

export default function OrdersScreen() {
  const orders = useOrders();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={orders.isRefetching} onRefresh={() => void orders.refetch()} />}
      contentContainerStyle={{ padding: 16, gap: 14 }}>
      <View style={{ gap: 6 }}>
        <Text selectable style={{ color: '#181b16', fontSize: 30, fontWeight: '900' }}>
          Đơn hàng
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          Theo dõi trạng thái đơn đã tạo bằng Clerk account hiện tại.
        </Text>
      </View>
      {orders.isPending ? <ActivityIndicator color="#50734a" size="large" /> : null}
      {orders.isError ? (
        <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '900' }}>
          Không tải được đơn hàng.
        </Text>
      ) : null}
      {!orders.isPending && orders.data?.length === 0 ? (
        <View style={cardStyle}>
          <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
            Chưa có đơn hàng.
          </Text>
        </View>
      ) : null}
      {orders.data?.map((order) => (
        <Link key={order._id} href={`/(customer)/orders/${order._id}`} asChild>
          <Pressable
            style={({ pressed }) => ({
              gap: 8,
              padding: 18,
              borderRadius: 22,
              borderCurve: 'continuous',
              backgroundColor: pressed ? '#f0f1e9' : '#fffdf7',
            })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text selectable style={{ color: '#181b16', fontSize: 18, fontWeight: '900' }}>
                {order.orderNumber}
              </Text>
              <Text selectable style={{ color: '#50734a', fontWeight: '900' }}>
                {orderStatusLabel(order.status)}
              </Text>
            </View>
            <Text selectable style={{ color: '#62685d' }}>
              {order.items.length} dòng hàng · {new Date(order.createdAt).toLocaleDateString('vi-VN')}
            </Text>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {formatPrice(order.total, order.currency.toUpperCase())}
            </Text>
          </Pressable>
        </Link>
      ))}
    </ScrollView>
  );
}

const cardStyle = {
  gap: 10,
  padding: 18,
  borderRadius: 22,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
};
