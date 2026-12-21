import { useRef } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { radius, type } from '@/theme/tokens';

type Props = {
  label: string;
  onConfirm: () => void;
  /** How long the person must keep pressing. */
  duration?: number;
};

/**
 * A destructive action that cannot happen by accident: press and hold while a bar fills, let go to cancel.
 * Screen reader users activate it directly, since holding is not possible for them.
 */
export function HoldToConfirm({ label, onConfirm, duration = 900 }: Props) {
  const { theme } = useTheme();
  const progress = useSharedValue(0);
  const confirmed = useRef(false);

  const finish = () => {
    if (confirmed.current) return;
    confirmed.current = true;
    haptic.success();
    onConfirm();
  };

  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Press and hold to confirm"
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={finish}
      onPressIn={() => {
        if (confirmed.current) return;
        haptic.tap();
        // A timer that decides whether something is deleted is not decoration, so it ignores Reduce Motion.
        progress.value = withTiming(1, { duration, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (completed) => {
          if (completed) scheduleOnRN(finish);
        });
      }}
      onPressOut={() => {
        if (confirmed.current) return;
        cancelAnimation(progress);
        progress.value = withTiming(0, { duration: 180, reduceMotion: ReduceMotion.Never });
      }}
      style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Animated.View style={[styles.fill, { backgroundColor: theme.danger }, fill]} />
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <Text style={[type.caption, styles.hint, { color: theme.muted }]}>Hold to confirm</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: radius.m, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingHorizontal: 16 },
  // The bar grows from the left edge across the whole button.
  fill: { ...StyleSheet.absoluteFill, opacity: 0.45, transformOrigin: 'left' },
  label: { ...type.body, fontWeight: '600' },
  hint: { marginTop: 2 },
});
