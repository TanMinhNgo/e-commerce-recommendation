import { useAuth } from '@clerk/expo';
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useProfile } from '@/features/auth/use-profile';
import { ShipperRealtimeProvider } from '@/features/shipper/shipper-realtime-provider';
import { useI18n } from '@/lib/i18n';

export default function ShipperLayout() {
  const { isLoaded, isSignedIn } = useAuth();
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
  if (profile.data?.role !== 'shipper') return <Redirect href="/access-denied" />;

  return (
    <>
      <ShipperRealtimeProvider />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: '#f7f3e8' },
        }}>
        <Stack.Screen name="orders/index" options={{ title: t('navAssignedOrders') }} />
        <Stack.Screen name="orders/[id]" options={{ title: t('navDeliveryDetail') }} />
      </Stack>
    </>
  );
}
