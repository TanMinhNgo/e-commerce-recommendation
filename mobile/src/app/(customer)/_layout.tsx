import { useAuth, useClerk } from '@clerk/expo';
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { LanguageToggle } from '@/components/language-toggle';
import { useProfile } from '@/features/auth/use-profile';
import { CustomerRealtimeProvider } from '@/features/orders/customer-realtime-provider';
import { useI18n } from '@/lib/i18n';

export default function CustomerLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const { t } = useI18n();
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
    <>
      <CustomerRealtimeProvider />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: '#f7f3e8' },
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <LanguageToggle />
              <Pressable hitSlop={12} onPress={() => void signOut()}>
                <Text selectable style={{ color: '#50734a', fontWeight: '800' }}>
                  {t('signOut')}
                </Text>
              </Pressable>
            </View>
          ),
        }}>
        <Stack.Screen name="index" options={{ title: 'Shoppy' }} />
        <Stack.Screen name="products/index" options={{ title: t('navProducts') }} />
        <Stack.Screen name="products/[slug]" options={{ title: t('navProductDetail') }} />
        <Stack.Screen name="cart" options={{ title: t('navCart') }} />
        <Stack.Screen name="checkout" options={{ title: t('navCheckout') }} />
        <Stack.Screen name="orders/index" options={{ title: t('navOrders') }} />
        <Stack.Screen name="orders/[id]" options={{ title: t('navOrderDetail') }} />
        <Stack.Screen name="account" options={{ title: t('navAccount') }} />
      </Stack>
    </>
  );
}
