import { useClerk } from '@clerk/expo';
import { Pressable, ScrollView, Text, View } from 'react-native';

export default function AccessDeniedScreen() {
  const { signOut } = useClerk();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20 }}>
      <View style={{ gap: 8 }}>
        <Text selectable style={{ fontSize: 30, fontWeight: '800', color: '#181b16' }}>
          Khu vực dành cho shipper
        </Text>
        <Text selectable style={{ color: '#62685d', fontSize: 16, lineHeight: 24 }}>
          Tài khoản hiện tại không có quyền truy cập ca giao hàng. Khách hàng tiếp tục sử dụng
          website Shoppy.
        </Text>
      </View>
      <Pressable
        onPress={() => void signOut()}
        style={{
          minHeight: 52,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 16,
          backgroundColor: '#181b16',
        }}>
        <Text selectable style={{ color: '#ffffff', fontWeight: '800' }}>
          Đăng xuất
        </Text>
      </Pressable>
    </ScrollView>
  );
}
