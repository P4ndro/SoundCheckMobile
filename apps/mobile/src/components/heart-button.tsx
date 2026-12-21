import { Pressable, StyleSheet, Text } from 'react-native';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { space, TOUCH, type } from '@/theme/tokens';

import { LiquidHeart } from './liquid-heart';

type Props = {
  active: boolean;
  onToggle: (next: boolean) => void;
  /** How many people hearted it. Left out when zero. */
  count?: number;
  label: string;
  size?: number;
};

/** A heart with a 44pt touch area, and the count beside it when there is one. */
export function HeartButton({ active, onToggle, count = 0, label, size = 22 }: Props) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      hitSlop={space.s}
      onPress={() => {
        haptic.tap();
        onToggle(!active);
      }}
      style={styles.button}>
      <LiquidHeart active={active} size={size} />
      {count > 0 && <Text style={[type.caption, { color: active ? theme.text : theme.muted, fontWeight: '600' }]}>{count}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: TOUCH, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs },
});
