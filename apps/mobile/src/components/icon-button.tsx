import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressFeel } from '@/hooks/use-press-feel';
import { haptic } from '@/lib/haptics';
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

/** A round icon button. It leans a little toward the finger, like a magnet, and dips when pressed. */
export function IconButton({ icon, label, onPress, active = false, primary = false }: Props) {
  const { theme } = useTheme();
  const feel = usePressFeel({ pressedScale: 0.9, pull: 0.2, size: TOUCH });
  const background = primary ? theme.accent : active ? theme.raised : theme.surface;
  const tint = primary ? theme.onAccent : active ? theme.accent : theme.muted;

  return (
    <Animated.View style={feel.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        onPressIn={feel.onPressIn}
        onPressOut={feel.onPressOut}
        onPress={() => {
          haptic.tap();
          onPress();
        }}
        style={[styles.button, { backgroundColor: background }]}>
        <SymbolView name={icon} tintColor={tint} size={22} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
});
