import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { useSignOut } from '@/features/auth/use-sign-out';
import { useTheme } from '@/theme/theme-context';
import { radius, space, type } from '@/theme/tokens';

/** Shown to someone who is in no band yet. They either start one or join with a code. */
export function NoBandScreen() {
  const { theme } = useTheme();
  const signOut = useSignOut();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.hero}>
        <View style={[styles.icon, { backgroundColor: theme.surface }]}>
          <SymbolView name={{ ios: 'person.3.fill', android: 'groups' }} tintColor={theme.accent} size={40} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Start your band
        </Text>
        <Text style={[styles.text, { color: theme.muted }]}>
          Create a band, or join one with a code from a bandmate, to share songs, setlists and gigs.
        </Text>
      </View>
      <View style={styles.actions}>
        <Button label="Create a band" onPress={() => router.push('/bands/new')} />
        <Button label="Join with a code" variant="secondary" onPress={() => router.push('/join')} />
        <Button label="Sign out" variant="secondary" onPress={() => void signOut()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space.xl, paddingBottom: space.l },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m },
  icon: { width: 88, height: 88, borderRadius: radius.m * 2, alignItems: 'center', justifyContent: 'center', marginBottom: space.m },
  title: { ...type.title, textAlign: 'center' },
  text: { ...type.body, textAlign: 'center', maxWidth: 320 },
  actions: { gap: space.m },
});
