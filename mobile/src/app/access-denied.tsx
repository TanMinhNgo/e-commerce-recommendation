import { useClerk } from '@clerk/expo';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { LanguageToggle } from '@/components/language-toggle';
import { useI18n } from '@/lib/i18n';

export default function AccessDeniedScreen() {
  const { signOut } = useClerk();
  const { t } = useI18n();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20 }}>
      <LanguageToggle />
      <View style={{ gap: 8 }}>
        <Text selectable style={{ fontSize: 30, fontWeight: '800', color: '#181b16' }}>
          {t('accessTitle')}
        </Text>
        <Text selectable style={{ color: '#62685d', fontSize: 16, lineHeight: 24 }}>
          {t('accessDescription')}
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
          {t('signOut')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
