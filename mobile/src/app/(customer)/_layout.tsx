import { useAuth, useClerk } from '@clerk/expo';
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useProfile } from '@/features/auth/use-profile';

export default function CustomerLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const profile = useProfile(isSignedIn === true);

  if (!isLoaded || (isSignedIn && profile.isPending)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#50734a" size="large" />
      </View>
    );
  }
  if (!isSignedIn) return <Redirect href="/sign-in" />;
  if (profile.data?.role !== 'customer') return <Redirect href="/access-denied" />;

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: '#f7f3e8' },
        headerRight: () => (
          <Pressable hitSlop={12} onPress={() => void signOut()}>
            <Text selectable style={{ color: '#50734a', fontWeight: '800' }}>
              Đăng xuất
            </Text>
          </Pressable>
        ),
      }}>
      <Stack.Screen name="index" options={{ title: 'Shoppy' }} />
      <Stack.Screen name="products/index" options={{ title: 'Sản phẩm' }} />
      <Stack.Screen name="products/[slug]" options={{ title: 'Chi tiết sản phẩm' }} />
      <Stack.Screen name="cart" options={{ title: 'Giỏ hàng' }} />
      <Stack.Screen name="checkout" options={{ title: 'Thanh toán' }} />
      <Stack.Screen name="orders/index" options={{ title: 'Đơn hàng' }} />
      <Stack.Screen name="orders/[id]" options={{ title: 'Chi tiết đơn' }} />
      <Stack.Screen name="account" options={{ title: 'Tài khoản' }} />
    </Stack>
  );
}
