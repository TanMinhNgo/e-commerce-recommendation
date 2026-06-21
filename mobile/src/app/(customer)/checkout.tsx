import { useAuth, useUser } from '@clerk/expo';
import { useMutation } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { createCheckout } from '@/features/checkout/api';

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `mobile-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function CheckoutScreen() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [email, setEmail] = useState(user?.primaryEmailAddress?.emailAddress ?? '');
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const checkout = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return createCheckout(token, {
        email: email.trim(),
        idempotencyKey,
        shippingAddress: {
          fullName: fullName.trim(),
          line1: line1.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: 'VN',
        },
      });
    },
    onSuccess: async (result) => {
      if (result.checkoutUrl) {
        await WebBrowser.openBrowserAsync(result.checkoutUrl);
        setIdempotencyKey(createIdempotencyKey());
      }
    },
  });

  const invalid =
    email.trim().length < 3 ||
    fullName.trim().length < 2 ||
    line1.trim().length < 3 ||
    city.trim().length < 2 ||
    state.trim().length < 2 ||
    postalCode.trim().length < 2;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={{ gap: 6 }}>
        <Text selectable style={{ color: '#181b16', fontSize: 30, fontWeight: '900' }}>
          Thanh toán
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          Shoppy chỉ mở Stripe Checkout do backend tạo. Ứng dụng không thu thập thẻ.
        </Text>
      </View>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label="Người nhận" value={fullName} onChangeText={setFullName} />
      <Field label="Địa chỉ" value={line1} onChangeText={setLine1} />
      <Field label="Thành phố" value={city} onChangeText={setCity} />
      <Field label="Tỉnh / khu vực" value={state} onChangeText={setState} />
      <Field label="Mã bưu chính" value={postalCode} onChangeText={setPostalCode} />
      {checkout.isError ? (
        <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
          Không thể tạo phiên thanh toán. Kiểm tra giỏ hàng và thử lại.
        </Text>
      ) : null}
      <Pressable
        disabled={invalid || checkout.isPending}
        onPress={() => checkout.mutate()}
        style={({ pressed }) => ({
          minHeight: 54,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 999,
          backgroundColor: invalid ? '#c8ccc1' : pressed ? '#30342d' : '#181b16',
        })}>
        <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
          {checkout.isPending ? 'Đang tạo phiên...' : 'Mở Stripe Checkout'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Field({
  keyboardType,
  label,
  onChangeText,
  value,
}: {
  keyboardType?: 'default' | 'email-address';
  label: string;
  onChangeText: (value: string) => void;
  value: string;
}) {
  return (
    <View style={{ gap: 7 }}>
      <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        style={{
          minHeight: 50,
          borderRadius: 16,
          backgroundColor: '#fffdf7',
          paddingHorizontal: 14,
          color: '#181b16',
        }}
        value={value}
      />
    </View>
  );
}
