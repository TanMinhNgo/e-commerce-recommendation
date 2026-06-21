import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { useCart, useUpdateCartItem } from '@/features/cart/queries';
import { formatPrice } from '@/features/shop/format';

export default function CartScreen() {
  const cart = useCart();
  const update = useUpdateCartItem();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={cart.isRefetching} onRefresh={() => void cart.refetch()} />}
      contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text selectable style={{ color: '#181b16', fontSize: 30, fontWeight: '900' }}>
          Giỏ hàng
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          Giá và tồn kho được backend xác nhận khi thêm hoặc cập nhật số lượng.
        </Text>
      </View>
      {cart.isPending ? <ActivityIndicator color="#50734a" size="large" /> : null}
      {cart.isError ? (
        <Message text="Không tải được giỏ hàng." onRetry={() => void cart.refetch()} />
      ) : null}
      {!cart.isPending && cart.data?.items.length === 0 ? (
        <View style={cardStyle}>
          <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
            Giỏ hàng đang trống.
          </Text>
          <Link href="/(customer)/products" asChild>
            <Pressable style={outlineButtonStyle}>
              <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
                Xem sản phẩm
              </Text>
            </Pressable>
          </Link>
        </View>
      ) : null}
      {cart.data?.items.map((item) => (
        <View key={`${item.productId}:${item.variantId ?? 'base'}`} style={cardStyle}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text selectable style={{ color: '#181b16', fontSize: 17, fontWeight: '900' }}>
                {item.name}
              </Text>
              {item.variantName ? (
                <Text selectable style={{ color: '#62685d' }}>
                  {item.variantName}
                </Text>
              ) : null}
              <Text selectable style={{ color: '#181b16', fontWeight: '800' }}>
                {formatPrice(item.lineTotal)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 8 }}>
              <Text selectable style={{ color: '#62685d' }}>
                SL {item.quantity}
              </Text>
              <Pressable
                disabled={update.isPending}
                onPress={() =>
                  update.mutate({
                    productId: item.productId,
                    ...(item.variantId ? { variantId: item.variantId } : {}),
                    quantity: 0,
                  })
                }>
                <Text selectable style={{ color: '#a4332a', fontWeight: '900' }}>
                  Xóa
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ))}
      {cart.data && cart.data.items.length > 0 ? (
        <View style={cardStyle}>
          <Text selectable style={{ color: '#62685d' }}>
            {cart.data.itemCount} sản phẩm
          </Text>
          <Text selectable style={{ color: '#181b16', fontSize: 24, fontWeight: '900' }}>
            {formatPrice(cart.data.subtotal)}
          </Text>
          <Link href="/(customer)/checkout" asChild>
            <Pressable style={primaryButtonStyle}>
              <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
                Thanh toán qua Stripe
              </Text>
            </Pressable>
          </Link>
        </View>
      ) : null}
    </ScrollView>
  );
}

function Message({ onRetry, text }: { onRetry: () => void; text: string }) {
  return (
    <View style={cardStyle}>
      <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '900' }}>
        {text}
      </Text>
      <Pressable onPress={onRetry} style={outlineButtonStyle}>
        <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
          Thử lại
        </Text>
      </Pressable>
    </View>
  );
}

const cardStyle = {
  gap: 12,
  padding: 18,
  borderRadius: 22,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
};
const primaryButtonStyle = {
  minHeight: 52,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 999,
  backgroundColor: '#181b16',
};
const outlineButtonStyle = {
  minHeight: 48,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#c8ccc1',
};
