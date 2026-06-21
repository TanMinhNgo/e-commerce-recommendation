import { useAuth } from '@clerk/expo';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useProfile } from '@/features/auth/use-profile';

export default function IndexScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const profile = useProfile(isSignedIn === true);

  if (!isLoaded || (isSignedIn && profile.isPending)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#50734a" size="large" />
      </View>
    );
  }
  if (!isSignedIn) {
    return <Redirect href="/sign-in" />;
  }
  if (profile.data?.role === 'shipper') {
    return <Redirect href="/(shipper)/orders" />;
  }
  if (profile.data?.role === 'customer') {
    return <Redirect href="/(customer)" />;
  }
  return <Redirect href="/access-denied" />;
}
