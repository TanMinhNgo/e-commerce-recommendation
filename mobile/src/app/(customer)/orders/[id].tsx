import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';

import { orderStatusLabel } from '@/features/orders/format';
import { useOrder } from '@/features/orders/queries';
import { formatPrice } from '@/features/shop/format';
import { useI18n } from '@/lib/i18n';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrder(id ?? '');
  const { t } = useI18n();

  if (order.isPending) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#50734a" size="large" />
      </View>
    );
  }
  if (order.isError || !order.data) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '900' }}>
          {t('orderOpenError')}
        </Text>
      </View>
    );
  }

  const data = order.data;
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={order.isRefetching} onRefresh={() => void order.refetch()} />}
      contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={cardStyle}>
        <Text selectable style={{ color: '#181b16', fontSize: 24, fontWeight: '900' }}>
          {data.orderNumber}
        </Text>
        <Text selectable style={{ color: '#50734a', fontWeight: '900' }}>
          {orderStatusLabel(data.status, t)}
        </Text>
        <Text selectable style={{ color: '#62685d' }}>
          {data.email}
        </Text>
      </View>
      <View style={cardStyle}>
        <Text selectable style={{ color: '#181b16', fontSize: 18, fontWeight: '900' }}>
          {t('orderProducts')}
        </Text>
        {data.items.map((item, index) => (
          <View key={`${item.productId}:${String(index)}`} style={{ gap: 3 }}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {item.quantity}x {item.name}
            </Text>
            <Text selectable style={{ color: '#62685d' }}>
              {formatPrice(item.lineTotal, data.currency.toUpperCase())}
            </Text>
          </View>
        ))}
      </View>
      <View style={cardStyle}>
        <Text selectable style={{ color: '#181b16', fontSize: 18, fontWeight: '900' }}>
          {t('orderShipTo')}
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          {data.shippingAddress.fullName}
          {'\n'}
          {data.shippingAddress.line1}, {data.shippingAddress.city}
        </Text>
      </View>
      <View style={cardStyle}>
        <Text selectable style={{ color: '#62685d' }}>
          {t('quoteSubtotal')} {formatPrice(data.subtotal, data.currency.toUpperCase())}
        </Text>
        <Text selectable style={{ color: '#62685d' }}>
          {t('quoteVoucher')} {formatPrice(data.discount, data.currency.toUpperCase())}
        </Text>
        <Text selectable style={{ color: '#62685d' }}>
          {t('quoteShipping')} {formatPrice(data.shipping, data.currency.toUpperCase())}
        </Text>
        <Text selectable style={{ color: '#181b16', fontSize: 24, fontWeight: '900' }}>
          {t('quoteTotal')} {formatPrice(data.total, data.currency.toUpperCase())}
        </Text>
      </View>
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
