import Constants from 'expo-constants';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Toggle } from '@/components/toggle';
import { useMe } from '@/features/auth/use-session';
import { useSignOut } from '@/features/auth/use-sign-out';
import { usePreferences, type Preferences } from '@/lib/preferences';
import { useTheme } from '@/theme/theme-context';
import { THEMES, type ThemeId } from '@/theme/themes';
import { radius, space, TOUCH, type } from '@/theme/tokens';

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[type.caption, styles.sectionTitle, { color: theme.muted }]}>
        {title}
      </Text>
      <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
    </View>
  );
}

function Row({ label, hint, children, onPress }: { label: string; hint?: string; children?: ReactNode; onPress?: () => void }) {
  const { theme } = useTheme();
  const content = (
    <>
      <View style={styles.rowText}>
        <Text style={[type.body, { color: theme.text }]}>{label}</Text>
        {hint ? <Text style={[type.caption, { color: theme.muted }]}>{hint}</Text> : null}
      </View>
      {children}
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      {content}
    </Pressable>
  ) : (
    <View style={styles.row}>{content}</View>
  );
}

const Divider = () => {
  const { theme } = useTheme();
  return <View style={[styles.divider, { backgroundColor: theme.border }]} />;
};

export function SettingsScreen() {
  const { theme, themeId, setThemeId } = useTheme();
  const { preferences, set } = usePreferences();
  const me = useMe();
  const signOut = useSignOut();

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You can sign back in at any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);

  const toggle = (name: Exclude<keyof Preferences, 'themeId'>, label: string, hint?: string) => (
    <Row label={label} hint={hint}>
      <Toggle label={label} value={preferences[name]} onValueChange={(value) => set(name, value)} />
    </Row>
  );

  return (
    <ScrollView contentContainerStyle={styles.screen} contentInsetAdjustmentBehavior="automatic">
      <Section title="Profile">
        <Row label={me.data?.name ?? 'Your profile'} hint={me.data?.instrument || 'Add your instrument'} onPress={() => router.push('/profile-edit')}>
          <Text style={{ color: theme.accent }}>Edit</Text>
        </Row>
      </Section>

      <Section title="Notifications">
        {toggle('eventReminders', 'Event reminders', 'Before gigs and rehearsals that have a reminder')}
        <Divider />
        {toggle('chatReminders', 'Chat reminders', 'For messages you or others set a reminder on')}
        <Divider />
        <Row label="Phone notification settings" hint="Turn notifications on or off for Soundcheck" onPress={() => void Linking.openSettings()} />
      </Section>

      <Section title="Appearance">
        <View style={styles.themes}>
          {(Object.keys(THEMES) as ThemeId[]).map((id) => (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={THEMES[id].name}
              accessibilityState={{ checked: id === themeId }}
              onPress={() => setThemeId(id)}
              style={[styles.theme, { backgroundColor: THEMES[id].background, borderColor: id === themeId ? THEMES[id].accent : theme.border }]}>
              <View style={[styles.swatch, { backgroundColor: THEMES[id].accent }]} />
              <Text style={[type.caption, { color: THEMES[id].text }]}>{THEMES[id].name}</Text>
            </Pressable>
          ))}
        </View>
        <Divider />
        {toggle('haptics', 'Haptic feedback', 'Small taps when you press and confirm')}
      </Section>

      <Section title="Songs">{toggle('chordsByDefault', 'Show chords', 'When a song opens')}</Section>

      <Section title="About">
        <Row label="Version">
          <Text style={{ color: theme.muted }}>{Constants.expoConfig?.version ?? ''}</Text>
        </Row>
      </Section>

      <Button label="Sign out" variant="danger" onPress={confirmSignOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: space.l, gap: space.l },
  section: { gap: space.s },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: space.s },
  group: { borderRadius: radius.m, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, minHeight: TOUCH + space.m, paddingHorizontal: space.l, paddingVertical: space.s },
  rowText: { flex: 1, gap: 2 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: space.l },
  themes: { flexDirection: 'row', gap: space.s, padding: space.m },
  theme: { flex: 1, alignItems: 'center', gap: space.xs, paddingVertical: space.m, borderRadius: radius.s, borderWidth: 2 },
  swatch: { width: 24, height: 24, borderRadius: 12 },
});
