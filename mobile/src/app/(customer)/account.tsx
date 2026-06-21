import { useUser } from '@clerk/expo';
import { Link } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useProfile } from '@/features/auth/use-profile';

export default function CustomerAccountScreen() {
  const { user } = useUser();
  const profile = useProfile();

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={{ gap: 8 }}>
        <Text selectable style={{ color: '#181b16', fontSize: 30, fontWeight: '900' }}>
          Tài khoản
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          Hồ sơ định danh do Clerk quản lý. Dữ liệu thương mại được đồng bộ từ backend.
        </Text>
      </View>
      <View style={cardStyle}>
        <Text selectable style={{ color: '#181b16', fontSize: 20, fontWeight: '900' }}>
          {user?.fullName || profile.data?.email || 'Shoppy customer'}
        </Text>
        <Text selectable style={{ color: '#62685d' }}>
          {profile.data?.email ?? user?.primaryEmailAddress?.emailAddress ?? 'Chưa có email'}
        </Text>
        <Text selectable style={{ color: '#62685d' }}>
          Role: {profile.data?.role ?? 'customer'}
        </Text>
      </View>
      <Link href="/(customer)/products" asChild>
        <Pressable style={buttonStyle}>
          <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
            Tiếp tục mua sắm
          </Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const cardStyle = {
  gap: 8,
  padding: 20,
  borderRadius: 22,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
};

const buttonStyle = {
  minHeight: 52,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 999,
  backgroundColor: '#181b16',
};
