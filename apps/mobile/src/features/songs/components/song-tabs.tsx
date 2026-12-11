import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';

import type { Part } from '../types';

const monospace = Platform.select({ ios: 'Menlo', default: 'monospace' });

export function SongTabs({ parts }: { parts: Part[] }) {
  const { theme } = useTheme();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {parts.length === 0 && <Text style={{ color: theme.muted }}>No tabs yet.</Text>}
      {parts.map((part, index) => (
        <View key={`${part.member}-${index}`} style={[styles.card, { backgroundColor: theme.surface }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            {part.instrument} · {part.member}
          </Text>
          {/* Tab lines must not wrap, so long ones scroll sideways. */}
          <ScrollView horizontal>
            <Text style={[styles.tab, { color: theme.muted }]}>{part.tab}</Text>
          </ScrollView>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  card: { borderRadius: 12, padding: 14, gap: 10 },
  title: { fontSize: 15, fontWeight: '600' },
  tab: { fontFamily: monospace, fontSize: 14, lineHeight: 20 },
});
