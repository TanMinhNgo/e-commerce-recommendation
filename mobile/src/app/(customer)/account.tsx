import { useUser } from '@clerk/expo';
import { Link } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useAddresses, useUpdatePreferences, useWishlist } from '@/features/account/queries';
import { useProfile } from '@/features/auth/use-profile';
import { ProductCard } from '@/features/shop/ProductCard';
import { useCategories } from '@/features/shop/queries';
import { useI18n } from '@/lib/i18n';

export default function CustomerAccountScreen() {
  const { user } = useUser();
  const { t } = useI18n();
  const profile = useProfile();
  const addresses = useAddresses();
  const wishlist = useWishlist();
  const categories = useCategories();
  const updatePreferences = useUpdatePreferences();
  const selectedCategories = profile.data?.preferences?.categories ?? [];

  const toggleCategory = (categoryId: string) => {
    const next = selectedCategories.includes(categoryId)
      ? selectedCategories.filter((id) => id !== categoryId)
      : [...selectedCategories, categoryId].slice(0, 10);
    updatePreferences.mutate({
      categories: next,
      tags: profile.data?.preferences?.tags ?? [],
    });
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={{ gap: 8 }}>
        <Text selectable style={{ color: '#181b16', fontSize: 30, fontWeight: '900' }}>
          {t('accountTitle')}
        </Text>
        <Text selectable style={{ color: '#62685d', lineHeight: 21 }}>
          {t('accountDescription')}
        </Text>
      </View>
      <View style={cardStyle}>
        <Text selectable style={{ color: '#181b16', fontSize: 20, fontWeight: '900' }}>
          {user?.fullName || profile.data?.email || t('accountFallbackName')}
        </Text>
        <Text selectable style={{ color: '#62685d' }}>
          {profile.data?.email ?? user?.primaryEmailAddress?.emailAddress ?? t('accountNoEmail')}
        </Text>
        <Text selectable style={{ color: '#62685d' }}>
          {t('accountRole', { role: profile.data?.role ?? 'customer' })}
        </Text>
      </View>

      <View style={cardStyle}>
        <Text selectable style={sectionTitleStyle}>
          {t('accountPreferences')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {categories.data?.map((category) => {
            const active = selectedCategories.includes(category._id);
            return (
              <Pressable
                disabled={updatePreferences.isPending}
                key={category._id}
                onPress={() => toggleCategory(category._id)}
                style={{
                  minHeight: 40,
                  justifyContent: 'center',
                  borderRadius: 999,
                  paddingHorizontal: 14,
                  backgroundColor: active ? '#181b16' : '#f7f3e8',
                  borderWidth: 1,
                  borderColor: active ? '#181b16' : '#d6dacd',
                }}>
                <Text selectable style={{ color: active ? '#ffffff' : '#181b16', fontWeight: '800' }}>
                  {category.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={cardStyle}>
        <Text selectable style={sectionTitleStyle}>
          {t('accountAddresses')}
        </Text>
        {addresses.data && addresses.data.length > 0 ? (
          addresses.data.map((address) => (
            <View key={address._id} style={{ gap: 3 }}>
              <Text selectable style={{ color: '#181b16', fontWeight: '900' }}>
                {address.label}
                {address.isDefault ? ` · ${t('accountDefault')}` : ''}
              </Text>
              <Text selectable style={{ color: '#62685d', lineHeight: 20 }}>
                {address.fullName} · {address.line1}
                {address.line2 ? `, ${address.line2}` : ''}, {address.city}, {address.state}{' '}
                {address.postalCode}
              </Text>
            </View>
          ))
        ) : (
          <Text selectable style={{ color: '#62685d' }}>
            {t('accountNoAddresses')}
          </Text>
        )}
      </View>

      <View style={{ gap: 12 }}>
        <Text selectable style={sectionTitleStyle}>
          {t('accountWishlist')}
        </Text>
        {wishlist.data && wishlist.data.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {wishlist.data.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </View>
        ) : (
          <View style={cardStyle}>
            <Text selectable style={{ color: '#62685d' }}>
              {t('accountNoWishlist')}
            </Text>
          </View>
        )}
      </View>

      <Link href="/(customer)/products" asChild>
        <Pressable style={buttonStyle}>
          <Text selectable style={{ color: '#ffffff', fontWeight: '900' }}>
            {t('accountContinue')}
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

const sectionTitleStyle = {
  color: '#181b16',
  fontSize: 20,
  fontWeight: '900' as const,
};

const buttonStyle = {
  minHeight: 52,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  borderRadius: 999,
  backgroundColor: '#181b16',
};
