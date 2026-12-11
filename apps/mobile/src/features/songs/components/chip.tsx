import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/theme-context';

type Props = { label: string; selected: boolean; onPress: () => void };

export function Chip({ label, selected, onPress }: Props) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? theme.accent : theme.surface }]}>
      <Text style={[styles.label, { color: selected ? theme.onAccent : theme.muted }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '500' },
});
