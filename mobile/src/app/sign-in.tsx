import { useAuth, useSignIn } from '@clerk/expo';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

export default function SignInScreen() {
  const { isSignedIn } = useAuth();
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  if (isSignedIn) {
    return <Redirect href="/" />;
  }

  const submit = async () => {
    if (!identifier.trim() || !password) return;
    setSubmitting(true);
    setError(undefined);
    try {
      const result = await signIn.password({
        emailAddress: identifier.trim(),
        password,
      });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (signIn.status !== 'complete') {
        setError('Tài khoản cần hoàn tất thêm bước xác minh trên Clerk.');
        return;
      }
      await signIn.finalize({
        navigate: ({ session, decorateUrl }) => {
          if (session?.currentTask) {
            setError('Tài khoản còn tác vụ bảo mật cần hoàn tất trên Clerk.');
            return;
          }
          router.replace(decorateUrl('/') as '/');
        },
      });
    } catch {
      setError('Không thể đăng nhập. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Shoppy Delivery' }} />
      <KeyboardAvoidingView
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 24 }}>
          <View style={{ gap: 8 }}>
            <Text selectable style={{ fontSize: 34, fontWeight: '800', color: '#181b16' }}>
              Ca giao hàng
            </Text>
            <Text selectable style={{ color: '#62685d', fontSize: 16, lineHeight: 24 }}>
              Đăng nhập bằng tài khoản shipper đã được cửa hàng cấp.
            </Text>
          </View>

          <View
            style={{
              gap: 16,
              padding: 20,
              borderRadius: 24,
              borderCurve: 'continuous',
              backgroundColor: '#fffdf7',
              boxShadow: '0 12px 32px rgba(24, 27, 22, 0.08)',
            }}>
            <View style={{ gap: 8 }}>
              <Text selectable style={{ color: '#30342d', fontWeight: '700' }}>
                Email hoặc tên đăng nhập
              </Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="username"
                value={identifier}
                onChangeText={setIdentifier}
                style={inputStyle}
              />
            </View>
            <View style={{ gap: 8 }}>
              <Text selectable style={{ color: '#30342d', fontWeight: '700' }}>
                Mật khẩu
              </Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="current-password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={() => void submit()}
                style={inputStyle}
              />
            </View>
            {error ? (
              <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', lineHeight: 20 }}>
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              disabled={submitting || fetchStatus === 'fetching' || !identifier.trim() || !password}
              onPress={() => void submit()}
              style={({ pressed }) => ({
                minHeight: 54,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 16,
                borderCurve: 'continuous',
                backgroundColor: pressed ? '#3f5d3a' : '#50734a',
                opacity:
                  submitting || fetchStatus === 'fetching' || !identifier.trim() || !password
                    ? 0.5
                    : 1,
              })}>
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text selectable style={{ color: '#ffffff', fontSize: 16, fontWeight: '800' }}>
                  Đăng nhập
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const inputStyle = {
  minHeight: 52,
  borderWidth: 1,
  borderColor: '#d8dbd2',
  borderRadius: 14,
  borderCurve: 'continuous' as const,
  paddingHorizontal: 14,
  color: '#181b16',
  backgroundColor: '#ffffff',
};
