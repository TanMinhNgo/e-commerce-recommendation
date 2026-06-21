import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';

import { ProductCard } from '@/features/shop/ProductCard';
import { useProducts } from '@/features/shop/queries';
import { useState } from 'react';

export default function ProductsScreen() {
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const products = useProducts({ search: submittedSearch, sort: 'newest' });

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
          Catalog
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          Tìm sản phẩm, xem giá và tồn kho trực tiếp từ backend.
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
          accessibilityLabel="Tìm kiếm sản phẩm"
          onChangeText={setSearch}
          onSubmitEditing={() => setSubmittedSearch(search)}
          placeholder="Tìm kiếm"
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
            Tìm
          </Text>
        </Pressable>
      </View>

      {products.isPending ? <ActivityIndicator color="#50734a" size="large" /> : null}
      {products.isError ? (
        <View style={messageCardStyle}>
          <Text selectable accessibilityRole="alert" style={{ color: '#a4332a', fontWeight: '800' }}>
            Không tải được catalog.
          </Text>
          <Pressable onPress={() => void products.refetch()} style={secondaryButtonStyle}>
            <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
              Thử lại
            </Text>
          </Pressable>
        </View>
      ) : null}
      {!products.isPending && products.data?.items.length === 0 ? (
        <View style={messageCardStyle}>
          <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
            Không có sản phẩm phù hợp.
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {products.data?.items.map((product) => <ProductCard key={product._id} product={product} />)}
      </View>
    </ScrollView>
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
