import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';

import { ProductCard } from '@/features/shop/ProductCard';
import { formatPrice } from '@/features/shop/format';
import { useCategories, useProducts, useVouchers } from '@/features/shop/queries';
import { useI18n } from '@/lib/i18n';
import { useState } from 'react';

export default function ProductsScreen() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [category, setCategory] = useState('');
  const products = useProducts({ search: submittedSearch, category, sort: 'newest' });
  const categories = useCategories();
  const vouchers = useVouchers();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={products.isRefetching} onRefresh={() => void products.refetch()} />
      }
      contentContainerStyle={{ padding: 16, gap: 18 }}>
      <View style={{ gap: 8 }}>
        <Text selectable style={{ color: '#181b16', fontSize: 30, fontWeight: '900' }}>
          {t('catalogTitle')}
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          {t('catalogDescription')}
        </Text>
      </View>

      <View
        style={{
          flexDirection: 'row',
          gap: 10,
          alignItems: 'center',
          padding: 8,
          borderRadius: 20,
          backgroundColor: '#fffdf7',
        }}>
        <TextInput
          accessibilityLabel={t('catalogSearch')}
          onChangeText={setSearch}
          onSubmitEditing={() => setSubmittedSearch(search)}
          placeholder={t('catalogSearch')}
          returnKeyType="search"
          style={{ flex: 1, minHeight: 44, paddingHorizontal: 12, color: '#181b16' }}
          value={search}
        />
        <Pressable
          onPress={() => setSubmittedSearch(search)}
          style={{
            minHeight: 44,
            justifyContent: 'center',
            borderRadius: 999,
            backgroundColor: '#181b16',
            paddingHorizontal: 16,
          }}>
          <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
            {t('catalogSearchButton')}
          </Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <FilterChip active={!category} label={t('catalogAll')} onPress={() => setCategory('')} />
        {categories.data?.map((item) => (
          <FilterChip
            active={category === item._id}
            key={item._id}
            label={item.name}
            onPress={() => setCategory(item._id)}
          />
        ))}
      </ScrollView>

      {vouchers.data && vouchers.data.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {vouchers.data.map((voucher) => (
            <View key={voucher._id} style={voucherStyle}>
              <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
                {voucher.code}
              </Text>
              <Text selectable style={{ color: '#62685d', fontSize: 12 }}>
                {voucher.discountType === 'percent'
                  ? `${voucher.discountValue}% off`
                  : `${formatPrice(voucher.discountValue)} off`}
                {voucher.minOrderAmount > 0
                  ? ` · ${t('catalogFrom', { amount: formatPrice(voucher.minOrderAmount) })}`
                  : ''}
              </Text>
            </View>
          ))}
        </ScrollView>
      ) : null}

      {products.isPending ? <ActivityIndicator color="#50734a" size="large" /> : null}
      {products.isError ? (
        <View style={messageCardStyle}>
          <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
            {t('catalogError')}
          </Text>
          <Pressable onPress={() => void products.refetch()} style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              {t('retry')}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {!products.isPending && products.data?.items.length === 0 ? (
        <View style={messageCardStyle}>
          <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
            {t('catalogEmpty')}
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {products.data?.items.map((product) => <ProductCard key={product._id} product={product} />)}
      </View>
    </ScrollView>
  );
}

function FilterChip({
  active,
  label,
  onPress,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        minHeight: 40,
        justifyContent: 'center',
        borderRadius: 999,
        paddingHorizontal: 14,
        backgroundColor: active ? '#181b16' : '#fffdf7',
        borderWidth: 1,
        borderColor: active ? '#181b16' : '#d6dacd',
      }}>
      <Text selectable style={{ color: active ? '#ffffff' : '#181b16', fontWeight: '800' }}>
        {label}
      </Text>
    </Pressable>
  );
}

const messageCardStyle = {
  gap: 14,
  padding: 20,
  borderRadius: 22,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
};

const secondaryButtonStyle = {
  minHeight: 48,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#c8ccc1',
};

const voucherStyle = {
  width: 180,
  gap: 4,
  padding: 14,
  borderRadius: 18,
  borderCurve: 'continuous' as const,
  backgroundColor: '#fffdf7',
  borderWidth: 1,
  borderColor: '#d6dacd',
};
