import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

import { useSignOut } from './use-sign-out';

/** The account could not be loaded. Signed in is not the same as signed out, so this is not the welcome screen. */
export function SessionErrorScreen({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { theme } = useTheme();
  const signOut = useSignOut();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.message}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Cannot load your account
        </Text>
        <Text style={[styles.detail, { color: theme.muted }]}>{error.message}</Text>
      </View>
      <View style={styles.actions}>
        <Button label="Try again" onPress={onRetry} />
        <Button label="Sign out" variant="secondary" onPress={() => void signOut()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space.xl, paddingBottom: space.l },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s },
  title: { ...type.title, textAlign: 'center' },
  detail: { ...type.body, textAlign: 'center' },
  actions: { gap: space.m },
});
