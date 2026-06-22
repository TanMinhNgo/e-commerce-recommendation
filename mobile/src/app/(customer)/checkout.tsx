import { useAuth, useUser } from '@clerk/expo';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { createCheckout, getCheckoutQuote } from '@/features/checkout/api';
import type { CheckoutQuote } from '@/features/checkout/types';
import { formatPrice } from '@/features/shop/format';
import { useI18n } from '@/lib/i18n';

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `mobile-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function CheckoutScreen() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const { t } = useI18n();
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [email, setEmail] = useState(user?.primaryEmailAddress?.emailAddress ?? '');
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [submittedVoucherCode, setSubmittedVoucherCode] = useState('');

  const quote = useQuery({
    queryKey: ['customer', 'checkout', 'quote', submittedVoucherCode],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return getCheckoutQuote(token, submittedVoucherCode);
    },
  });

  const checkout = useMutation({
    mutationFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Missing Clerk token');
      return createCheckout(token, {
        email: email.trim(),
        idempotencyKey,
        voucherCode: submittedVoucherCode,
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
          {t('checkoutTitle')}
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          {t('checkoutDescription')}
        </Text>
      </View>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label={t('checkoutRecipient')} value={fullName} onChangeText={setFullName} />
      <Field label={t('checkoutAddress')} value={line1} onChangeText={setLine1} />
      <Field label={t('checkoutCity')} value={city} onChangeText={setCity} />
      <Field label={t('checkoutState')} value={state} onChangeText={setState} />
      <Field label={t('checkoutPostalCode')} value={postalCode} onChangeText={setPostalCode} />
      <View style={{ gap: 8 }}>
        <Field
          label="Voucher"
          value={voucherCode}
          onChangeText={(value) => setVoucherCode(value.toUpperCase())}
          autoCapitalize="characters"
        />
        <Pressable
          onPress={() => setSubmittedVoucherCode(voucherCode.trim().toUpperCase())}
          style={secondaryButtonStyle}>
          <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
            {t('checkoutApplyVoucher')}
          </Text>
        </Pressable>
      </View>
      {quote.isError ? (
        <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
          {t('checkoutVoucherError')}
        </Text>
      ) : null}
      {quote.data ? <QuoteSummary quote={quote.data} /> : null}
      {checkout.isError ? (
        <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
          {t('checkoutError')}
        </Text>
      ) : null}
      <Pressable
        disabled={invalid || checkout.isPending || quote.isPending || !quote.data}
        onPress={() => checkout.mutate()}
        style={({ pressed }) => ({
          minHeight: 54,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 999,
          backgroundColor:
            invalid || quote.isPending || !quote.data ? '#c8ccc1' : pressed ? '#30342d' : '#181b16',
        })}>
        <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
          {checkout.isPending ? t('checkoutPending') : t('checkoutOpenStripe')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function Field({
  autoCapitalize,
  keyboardType,
  label,
  onChangeText,
  value,
}: {
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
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
        autoCapitalize={autoCapitalize ?? (keyboardType === 'email-address' ? 'none' : 'words')}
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

function QuoteSummary({ quote }: { quote: CheckoutQuote }) {
  const { t } = useI18n();
  return (
    <View style={quoteStyle}>
      <SummaryRow label={t('quoteSubtotal')} value={formatPrice(quote.originalSubtotal)} />
      <SummaryRow label={t('quoteProductDiscount')} value={`-${formatPrice(quote.productDiscount)}`} />
      <SummaryRow
        label={quote.voucherCode ? `${t('quoteVoucher')} ${quote.voucherCode}` : t('quoteVoucher')}
        value={`-${formatPrice(quote.discount)}`}
      />
      <SummaryRow label={t('quoteShipping')} value={quote.shipping === 0 ? t('quoteFree') : formatPrice(quote.shipping)} />
      <View style={{ height: 1, backgroundColor: '#d6dacd' }} />
      <SummaryRow label={t('quoteTotal')} value={formatPrice(quote.total)} strong />
    </View>
  );
}

function SummaryRow({ label, strong, value }: { label: string; strong?: boolean; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text selectable style={{ color: '#62685d', fontWeight: strong ? '900' : '700' }}>
        {label}
      </Text>
      <Text selectable style={{ color: '#181b16', fontWeight: strong ? '900' : '800' }}>
        {value}
      </Text>
    </View>
  );
}

const secondaryButtonStyle = {
  minHeight: 46,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#c8ccc1',
  backgroundColor: '#fffdf7',
};

const quoteStyle = {
  gap: 10,
  padding: 16,
  borderRadius: 18,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
};
