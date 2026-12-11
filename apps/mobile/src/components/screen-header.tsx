import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BandSwitcher } from '@/features/bands/band-switcher';
import { useTheme } from '@/theme/theme-context';
import { space, type } from '@/theme/tokens';

/** Band switcher and large title, shared by the main tabs. Children are the title's actions. */
export function ScreenHeader({ title, children }: { title: string; children?: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={styles.header}>
      <BandSwitcher />
      <View style={styles.row}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {title}
        </Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.l },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  title: { ...type.largeTitle, flex: 1 },
});
