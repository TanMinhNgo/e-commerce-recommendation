import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { formatAddress, formatMoney, getStatusLabel } from '@/features/shipper/format';
import { useAssignedOrders, useDeliveryMutation } from '@/features/shipper/queries';
import type { DeliveryActionStatus } from '@/features/shipper/types';
import { ApiError } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n';

export default function DeliveryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { locale, t } = useI18n();
  const orders = useAssignedOrders();
  const mutation = useDeliveryMutation();
  const [failureOpen, setFailureOpen] = useState(false);
  const [failureNote, setFailureNote] = useState('');
  const order = orders.data?.find((candidate) => candidate._id === id);

  const runAction = (status: DeliveryActionStatus, note?: string) => {
    if (!order) return;
    mutation.mutate(
      { orderId: order._id, status, ...(note ? { note } : {}) },
      {
        onSuccess: async () => {
          if (process.env.EXPO_OS === 'ios') {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
          setFailureOpen(false);
          router.back();
        },
        onError: (error) => {
          Alert.alert(
            t('deliveryUpdateErrorTitle'),
            error instanceof ApiError ? error.message : t('deliveryUpdateErrorFallback'),
          );
        },
      },
    );
  };

  const confirm = (status: DeliveryActionStatus, title: string, message: string) => {
    Alert.alert(title, message, [
      { text: t('deliveryCancel'), style: 'cancel' },
      { text: t('deliveryConfirm'), onPress: () => runAction(status) },
    ]);
  };

  if (orders.isPending) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#50734a" size="large" />
      </View>
    );
  }
  if (!order) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
        <Text selectable style={{ fontSize: 24, fontWeight: '800', color: '#181b16' }}>
          {t('deliveryMissingTitle')}
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 22 }}>
          {t('deliveryMissingDescription')}
        </Text>
      </ScrollView>
    );
  }

  const address = formatAddress(order.shippingAddress);
  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, paddingBottom: 36, gap: 16 }}>
        <View style={cardStyle}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <Text selectable style={{ fontSize: 22, fontWeight: '800', color: '#181b16' }}>
              {order.orderNumber}
            </Text>
            <Text selectable style={{ color: '#50734a', fontWeight: '800' }}>
              {getStatusLabel(order.status, t)}
            </Text>
          </View>
          <Text selectable style={{ color: '#62685d' }}>
            {formatMoney(order.total, order.currency, locale)}
          </Text>
        </View>

        <View style={cardStyle}>
          <Text selectable style={sectionTitleStyle}>
            {t('deliveryRecipient')}
          </Text>
          <Text selectable style={{ color: '#181b16', fontSize: 17, fontWeight: '800' }}>
            {order.shippingAddress.fullName}
          </Text>
          <Text selectable style={{ color: '#62685d', lineHeight: 22 }}>
            {address}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => void Clipboard.setStringAsync(address)}
              style={[secondaryActionStyle, { flex: 1 }]}>
              <Text selectable style={secondaryActionTextStyle}>
                {t('deliveryCopyAddress')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void Linking.openURL(`mailto:${order.email}`)}
              style={[secondaryActionStyle, { flex: 1 }]}>
              <Text selectable style={secondaryActionTextStyle}>
                {t('deliveryEmail')}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={cardStyle}>
          <Text selectable style={sectionTitleStyle}>
            {t('deliveryProducts')}
          </Text>
          {order.items.map((item, index) => (
            <View
              key={`${item.productId}:${item.variantName ?? index}`}
              style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text selectable style={{ color: '#30342d', fontWeight: '700' }}>
                  {item.name}
                </Text>
                {item.variantName ? (
                  <Text selectable style={{ color: '#73786d' }}>
                    {item.variantName}
                  </Text>
                ) : null}
              </View>
              <Text selectable style={{ color: '#181b16', fontVariant: ['tabular-nums'] }}>
                x{item.quantity}
              </Text>
            </View>
          ))}
        </View>

        {order.fulfillment?.deliveryFailureReason ? (
          <View style={[cardStyle, { backgroundColor: '#fff1ed' }]}>
            <Text selectable style={sectionTitleStyle}>
              {t('deliveryPreviousFailure')}
            </Text>
            <Text selectable style={{ color: '#8a342c', lineHeight: 22 }}>
              {order.fulfillment.deliveryFailureReason}
            </Text>
          </View>
        ) : null}

        <View style={{ gap: 10 }}>
          {order.status === 'ready_for_pickup' || order.status === 'delivery_failed' ? (
            <Pressable
              disabled={mutation.isPending}
              onPress={() =>
                confirm('shipping', t('deliveryPickupConfirmTitle'), t('deliveryPickupConfirmBody'))
              }
              style={primaryActionStyle}>
              <Text selectable style={primaryActionTextStyle}>
                {t('deliveryPickedUp')}
              </Text>
            </Pressable>
          ) : null}
          {order.status === 'shipping' ? (
            <>
              <Pressable
                disabled={mutation.isPending}
                onPress={() =>
                  confirm('delivered', t('deliverySuccessConfirmTitle'), t('deliverySuccessConfirmBody'))
                }
                style={primaryActionStyle}>
                <Text selectable style={primaryActionTextStyle}>
                  {t('deliverySuccess')}
                </Text>
              </Pressable>
              <Pressable
                disabled={mutation.isPending}
                onPress={() => setFailureOpen(true)}
                style={dangerActionStyle}>
                <Text selectable style={{ color: '#9c3028', fontWeight: '800' }}>
                  {t('deliveryFailed')}
                </Text>
              </Pressable>
            </>
          ) : null}
          {mutation.isPending ? <ActivityIndicator color="#50734a" /> : null}
        </View>
      </ScrollView>

      <Modal
        animationType="slide"
        transparent
        visible={failureOpen}
        onRequestClose={() => setFailureOpen(false)}>
        <View
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(24, 27, 22, 0.35)',
          }}>
          <View
            style={{
              gap: 16,
              padding: 24,
              paddingBottom: 36,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderCurve: 'continuous',
              backgroundColor: '#fffdf7',
            }}>
            <Text selectable style={{ fontSize: 22, fontWeight: '800', color: '#181b16' }}>
              {t('deliveryFailureReason')}
            </Text>
            <TextInput
              autoFocus
              multiline
              placeholder={t('deliveryFailurePlaceholder')}
              value={failureNote}
              onChangeText={setFailureNote}
              style={{
                minHeight: 110,
                borderWidth: 1,
                borderColor: '#d8dbd2',
                borderRadius: 16,
                borderCurve: 'continuous',
                padding: 14,
                textAlignVertical: 'top',
                color: '#181b16',
              }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => setFailureOpen(false)}
                style={[secondaryActionStyle, { flex: 1 }]}>
                <Text selectable style={secondaryActionTextStyle}>
                  {t('deliveryCancel')}
                </Text>
              </Pressable>
              <Pressable
                disabled={failureNote.trim().length < 3 || mutation.isPending}
                onPress={() => runAction('delivery_failed', failureNote.trim())}
                style={[primaryActionStyle, { flex: 1, opacity: failureNote.trim().length < 3 ? 0.5 : 1 }]}>
                <Text selectable style={primaryActionTextStyle}>
                  {t('deliveryConfirm')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const cardStyle = {
  gap: 14,
  padding: 18,
  borderRadius: 22,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
  boxShadow: '0 8px 24px rgba(24, 27, 22, 0.07)',
};

const sectionTitleStyle = {
  color: '#62685d',
  fontSize: 13,
  fontWeight: '800' as const,
  textTransform: 'uppercase' as const,
  letterSpacing: 0.8,
};

const primaryActionStyle = {
  minHeight: 56,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 16,
  borderCurve: 'continuous' as const,
  backgroundColor: '#50734a',
};

const primaryActionTextStyle = {
  color: '#ffffff',
  fontSize: 16,
  fontWeight: '800' as const,
};

const secondaryActionStyle = {
  minHeight: 50,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderWidth: 1,
  borderColor: '#c8ccc1',
  borderRadius: 14,
  borderCurve: 'continuous' as const,
};

const secondaryActionTextStyle = {
  color: '#30342d',
  fontWeight: '800' as const,
  textAlign: 'center' as const,
};

const dangerActionStyle = {
  minHeight: 56,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderWidth: 1,
  borderColor: '#d9968f',
  borderRadius: 16,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fff4f1',
};
