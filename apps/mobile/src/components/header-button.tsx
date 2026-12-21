import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressFeel } from '@/hooks/use-press-feel';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { TOUCH } from '@/theme/tokens';

const KINDS = {
  cancel: { icon: { ios: 'xmark', android: 'close' }, label: 'Cancel' },
  confirm: { icon: { ios: 'checkmark', android: 'check' }, label: 'Save' },
  edit: { icon: { ios: 'pencil', android: 'edit' }, label: 'Edit' },
} as const satisfies Record<string, { icon: SymbolViewProps['name']; label: string }>;

type Props = {
  kind: keyof typeof KINDS;
  onPress: () => void;
  /** Spoken name when it is not the usual one for this kind, such as "Send" or "Create". */
  label?: string;
  /** Shows a spinner in place of the icon while the action is under way. */
  busy?: boolean;
};

/** The icon button for a screen header: close, confirm or edit. The confirm kind is drawn in the accent colour. */
export function HeaderButton({ kind, onPress, label, busy = false }: Props) {
  const { theme } = useTheme();
  const feel = usePressFeel({ pressedScale: 0.88 });
  const { icon, label: defaultLabel } = KINDS[kind];
  const tint = kind === 'confirm' ? theme.accent : theme.text;

  return (
    <Animated.View style={feel.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? defaultLabel}
        accessibilityState={{ busy, disabled: busy }}
        disabled={busy}
        hitSlop={4}
        onPressIn={feel.onPressIn}
        onPressOut={feel.onPressOut}
        onPress={() => {
          haptic.tap();
          onPress();
        }}
        style={styles.button}>
        {busy ? <ActivityIndicator color={tint} /> : <SymbolView name={icon} tintColor={tint} size={kind === 'confirm' ? 22 : 20} weight={kind === 'confirm' ? 'bold' : 'regular'} />}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
