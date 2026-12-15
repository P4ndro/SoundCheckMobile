import { useHostedAuth } from '@clerk/expo/hosted-auth';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

type Mode = 'sign-up' | 'sign-in';

export function WelcomeScreen() {
  const { theme } = useTheme();
  const { startHostedAuth } = useHostedAuth();
  const [busy, setBusy] = useState<Mode | null>(null);
  const [error, setError] = useState('');

  const start = async (mode: Mode) => {
    setBusy(mode);
    setError('');
    try {
      // Opens Clerk's sign-in page. When it finishes, the app notices on its own and moves on.
      await startHostedAuth({ mode });
    } catch {
      setError('Sign-in did not finish. Try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.hero}>
        <View style={[styles.logo, { backgroundColor: theme.accent }]}>
          <SymbolView name={{ ios: 'waveform', android: 'graphic_eq' }} tintColor={theme.onAccent} size={44} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Soundcheck
        </Text>
        <Text style={[styles.tagline, { color: theme.muted }]}>Songs, setlists, gigs and chat for your band, in one place.</Text>
      </View>

      <View style={styles.actions}>
        {error ? (
          <Text accessibilityRole="alert" style={[styles.error, { color: theme.danger }]}>
            {error}
          </Text>
        ) : null}
        <Button label="Get started" loading={busy === 'sign-up'} disabled={busy !== null} onPress={() => void start('sign-up')} />
        <Button
          label="I already have an account"
          variant="secondary"
          loading={busy === 'sign-in'}
          disabled={busy !== null}
          onPress={() => void start('sign-in')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space.xl, paddingBottom: space.l },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m },
  logo: { width: 88, height: 88, borderRadius: radius.m * 2, alignItems: 'center', justifyContent: 'center', marginBottom: space.m },
  title: { ...type.largeTitle },
  tagline: { ...type.body, textAlign: 'center', maxWidth: 300 },
  actions: { gap: space.m },
  error: { ...type.secondary, textAlign: 'center' },
});
