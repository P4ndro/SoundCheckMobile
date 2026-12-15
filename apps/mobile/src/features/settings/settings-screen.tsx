import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { useMe } from '@/features/auth/use-session';
import { useSignOut } from '@/features/auth/use-sign-out';
import { useTheme } from '@/theme/theme-context';
import { THEMES, type ThemeId } from '@/theme/themes';

export function SettingsScreen() {
  const { theme, themeId, setThemeId } = useTheme();
  const me = useMe();
  const signOut = useSignOut();

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You can sign back in at any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text accessibilityRole="header" style={{ color: theme.muted }}>
        Account
      </Text>
      <View style={[styles.account, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.name, { color: theme.text }]}>{me.data?.name ?? 'Signed in'}</Text>
        {me.data?.instrument ? <Text style={{ color: theme.muted }}>{me.data.instrument}</Text> : null}
      </View>
      <Button label="Sign out" variant="danger" onPress={confirmSignOut} />

      <Text accessibilityRole="header" style={[styles.section, { color: theme.muted }]}>
        Theme
      </Text>
      {(Object.keys(THEMES) as ThemeId[]).map((id) => (
        <Pressable
          key={id}
          accessibilityRole="radio"
          accessibilityState={{ checked: id === themeId }}
          onPress={() => setThemeId(id)}
          style={[
            styles.option,
            { backgroundColor: THEMES[id].surface, borderColor: id === themeId ? THEMES[id].accent : THEMES[id].border },
          ]}>
          <View style={[styles.swatch, { backgroundColor: THEMES[id].accent }]} />
          <Text style={[styles.name, { color: theme.text }]}>{THEMES[id].name}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  section: { marginTop: 16 },
  account: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 12, borderWidth: 2, paddingHorizontal: 16 },
  swatch: { width: 24, height: 24, borderRadius: 12 },
  name: { fontSize: 16 },
});
