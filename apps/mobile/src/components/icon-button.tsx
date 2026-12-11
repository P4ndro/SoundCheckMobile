import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/theme-context';
import { TOUCH } from '@/theme/tokens';

type Props = {
  icon: SymbolViewProps['name'];
  label: string;
  onPress: () => void;
  /** Highlights a toggle that is on. */
  active?: boolean;
  /** Solid accent circle, for the one main action in a group. */
  primary?: boolean;
};

export function IconButton({ icon, label, onPress, active = false, primary = false }: Props) {
  const { theme } = useTheme();
  const background = primary ? theme.accent : active ? theme.raised : theme.surface;
  const tint = primary ? theme.onAccent : active ? theme.accent : theme.muted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: background, opacity: pressed ? 0.6 : 1 }]}>
      <SymbolView name={icon} tintColor={tint} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
});
