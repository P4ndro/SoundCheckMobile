import { useNavigation } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Avatar } from '@/components/avatar';
import { useTheme } from '@/theme/theme-context';
import { space, TOUCH, type } from '@/theme/tokens';

import { useCurrentBand } from './bands-context';

/** Shows the active band and opens the side menu. */
export function BandSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme } = useTheme();
  const currentBand = useCurrentBand();
  const navigation = useNavigation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${currentBand.name}. Open menu`}
      hitSlop={8}
      // Bubbles up from the tab navigator to the drawer around it.
      onPress={() => navigation.dispatch({ type: 'OPEN_DRAWER' })}
      style={({ pressed }) => [styles.button, compact && styles.compact, { opacity: pressed ? 0.6 : 1 }]}>
      <Avatar name={currentBand.name} color={currentBand.color} uri={currentBand.avatarUrl} />
      {!compact && (
        <>
          <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {currentBand.name}
          </Text>
          <SymbolView name={{ ios: 'chevron.down', android: 'expand_more' }} tintColor={theme.muted} size={14} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: TOUCH, alignSelf: 'flex-start' },
  compact: { marginLeft: space.l },
  name: { ...type.body, fontWeight: '600', flexShrink: 1 },
});
