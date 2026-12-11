import { Pressable, Text } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { type } from '@/theme/tokens';

/** Cancel / Save style text button for a modal's header. */
export function HeaderTextButton({ label, onPress, bold = false }: { label: string; onPress: () => void; bold?: boolean }) {
  const { theme } = useTheme();
  return (
    <Pressable accessibilityRole="button" hitSlop={12} onPress={onPress}>
      <Text style={[type.body, { color: theme.accent, fontWeight: bold ? '700' : '400' }]}>{label}</Text>
    </Pressable>
  );
}
