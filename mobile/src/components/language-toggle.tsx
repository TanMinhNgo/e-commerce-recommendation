import { Pressable, Text, View } from 'react-native';

import { useI18n } from '@/lib/i18n';

export function LanguageToggle() {
  const { locale, setLocale, t } = useI18n();
  return (
    <View
      accessibilityLabel={t('language')}
      style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
      {(['vi', 'en'] as const).map((item) => {
        const active = locale === item;
        return (
          <Pressable
            accessibilityRole="button"
            key={item}
            onPress={() => setLocale(item)}
            style={{
              minHeight: 32,
              minWidth: 38,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 999,
              backgroundColor: active ? '#181b16' : '#fffdf7',
              borderWidth: 1,
              borderColor: active ? '#181b16' : '#d6dacd',
            }}>
            <Text selectable style={{ color: active ? '#ffffff' : '#181b16', fontWeight: '900' }}>
              {t(item)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
