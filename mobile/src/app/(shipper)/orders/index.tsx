import { useClerk } from '@clerk/expo';
import { Link, Stack } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { getStatusLabel } from '@/features/shipper/format';
import { useAssignedOrders } from '@/features/shipper/queries';
import { LanguageToggle } from '@/components/language-toggle';
import { useI18n } from '@/lib/i18n';

export default function AssignedOrdersScreen() {
  const orders = useAssignedOrders();
  const { signOut } = useClerk();
  const { t } = useI18n();

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <LanguageToggle />
              <Pressable onPress={() => void signOut()} hitSlop={12}>
                <Text selectable style={{ color: '#50734a', fontWeight: '700' }}>
                  {t('signOut')}
                </Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl refreshing={orders.isRefetching} onRefresh={() => void orders.refetch()} />
        }
        contentContainerStyle={{ padding: 16, gap: 14 }}>
        <View style={{ gap: 6, paddingBottom: 4 }}>
          <Text selectable style={{ fontSize: 28, fontWeight: '800', color: '#181b16' }}>
            {t('shipperToday')}
          </Text>
          <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
            {t('shipperDescription')}
          </Text>
        </View>

        {orders.isPending ? <ActivityIndicator color="#50734a" size="large" /> : null}
        {orders.isError ? (
          <View style={messageCardStyle}>
            <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '700' }}>
              {t('shipperLoadError')}
            </Text>
            <Pressable onPress={() => void orders.refetch()} style={secondaryButtonStyle}>
              <Text selectable style={{ color: '#181b16', fontWeight: '800' }}>
                {t('retry')}
              </Text>
            </Pressable>
          </View>
        ) : null}
        {!orders.isPending && !orders.isError && orders.data?.length === 0 ? (
          <View style={messageCardStyle}>
            <Text selectable style={{ color: '#181b16', fontSize: 18, fontWeight: '800' }}>
              {t('shipperEmptyTitle')}
            </Text>
            <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
              {t('shipperEmptyDescription')}
            </Text>
          </View>
        ) : null}

        {orders.data?.map((order) => (
          <Link key={order._id} href={`/(shipper)/orders/${order._id}`} asChild>
            <Pressable
              style={({ pressed }) => ({
                gap: 12,
                padding: 18,
                borderRadius: 22,
                borderCurve: 'continuous',
                backgroundColor: pressed ? '#f0f1e9' : '#fffdf7',
                boxShadow: '0 8px 24px rgba(24, 27, 22, 0.07)',
              })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <Text selectable style={{ color: '#181b16', fontSize: 18, fontWeight: '800' }}>
                  {order.orderNumber}
                </Text>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: order.status === 'shipping' ? '#dcebd8' : '#f2e4ba',
                  }}>
                  <Text selectable style={{ color: '#33452f', fontSize: 12, fontWeight: '800' }}>
                    {getStatusLabel(order.status, t)}
                  </Text>
                </View>
              </View>
              <View style={{ gap: 4 }}>
                <Text selectable style={{ color: '#30342d', fontWeight: '700' }}>
                  {order.shippingAddress.fullName}
                </Text>
                <Text selectable numberOfLines={2} style={{ color: '#62685d', lineHeight: 20 }}>
                  {order.shippingAddress.line1}, {order.shippingAddress.city}
                </Text>
                <Text selectable style={{ color: '#62685d' }}>
                  {t('shipperItemCount', {
                    count: order.items.reduce((total, item) => total + item.quantity, 0),
                  })}
                </Text>
              </View>
            </Pressable>
          </Link>
        ))}
      </ScrollView>
    </>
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
  minHeight: 48,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#c8ccc1',
};
